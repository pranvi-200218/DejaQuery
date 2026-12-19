import {
  isDevQuery,
  normalize,
  findOrCreateCluster,
  registerHit,
  shouldNudge,
} from '../core/clusterEngine.js';
import { extractSearchQuery } from '../core/queryUtils.js';
import {
  getStorageState,
  setStorageState,
  clearAllLocalData,
} from '../core/storage.js';
import { performSync } from '../core/syncClient.js';

const SYNC_ALARM_NAME = 'dejaquery-sync';

function ensureSyncAlarm() {
  chrome.alarms.get(SYNC_ALARM_NAME, (existing) => {
    if (!existing) {
      chrome.alarms.create(SYNC_ALARM_NAME, { periodInMinutes: 5 });
    }
  });
}

chrome.runtime.onInstalled.addListener(ensureSyncAlarm);
chrome.runtime.onStartup.addListener(ensureSyncAlarm);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM_NAME) {
    runSync();
  }
});

function createClientId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `sh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

async function runSync() {
  const state = await getStorageState();
  const result = await performSync(state);

  if (result.tokenExpired) {
    await setStorageState({ auth: result.auth });
    return result;
  }

  if (result.ok) {
    const patch = {
      clusters: result.clusters,
      sheets: result.sheets,
      lastSyncAt: result.lastSyncAt,
    };
    if (result.settings) {
      if (typeof result.settings.nudgeThreshold === 'number') {
        patch.nudgeThreshold = result.settings.nudgeThreshold;
      }
      if (typeof result.settings.paused === 'boolean') {
        patch.paused = result.settings.paused;
      }
      if (Array.isArray(result.settings.domainDenylist)) {
        patch.domainDenylist = result.settings.domainDenylist;
      }
    }
    await setStorageState(patch);
  }

  return result;
}

async function handleAuth(mode, { email, password, apiBaseUrl }) {
  const state = await getStorageState();
  const baseUrl = (apiBaseUrl || state.apiBaseUrl || 'http://localhost:4000').replace(
    /\/$/,
    ''
  );
  const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';

  let res;
  try {
    res = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return { ok: false, error: 'Cannot reach backend server.' };
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    return { ok: false, error: `Server error (${res.status})` };
  }

  if (!res.ok) {
    return { ok: false, error: data.error || 'Authentication failed' };
  }

  const auth = {
    token: data.token,
    email: data.user.email,
    tokenExpired: false,
  };

  await setStorageState({
    apiBaseUrl: baseUrl,
    auth,
    nudgeThreshold: data.user.nudgeThreshold ?? state.nudgeThreshold,
    paused: data.user.paused ?? state.paused,
    domainDenylist: data.user.domainDenylist ?? state.domainDenylist,
  });

  await runSync();
  return { ok: true, auth };
}

async function handleProcessSearch({ url }) {
  const state = await getStorageState();
  if (state.paused) {
    return { skipped: true, reason: 'paused' };
  }

  if (Array.isArray(state.domainDenylist) && state.domainDenylist.length > 0) {
    try {
      const host = new URL(url).hostname.toLowerCase();
      const isDenied = state.domainDenylist.some(
        (d) => host === d || host.endsWith(`.${d}`)
      );
      if (isDenied) {
        return { skipped: true, reason: 'denylisted' };
      }
    } catch {
      return { skipped: true, reason: 'invalid-url' };
    }
  }

  const q = extractSearchQuery(url);
  if (!q || !isDevQuery(q)) {
    return { skipped: true, reason: 'non-dev' };
  }

  const tokens = normalize(q);
  if (tokens.length === 0) {
    return { skipped: true, reason: 'empty-tokens' };
  }

  const activeClusters = state.clusters.filter((c) => !c.deleted);
  const { cluster, clusters } = findOrCreateCluster(
    tokens,
    activeClusters,
    q
  );

  const existingSheet = state.sheets.find(
    (s) => s.clusterClientId === cluster.clientId && !s.deleted
  );

  let updatedCluster = cluster;
  if (!existingSheet && cluster.status !== 'sheeted') {
    updatedCluster = {
      ...registerHit(cluster, Date.now()),
      synced: false,
    };

    const deletedClusters = state.clusters.filter((c) => c.deleted);
    const nextClusters = clusters
      .map((c) =>
        c.clientId === updatedCluster.clientId ? updatedCluster : c
      )
      .concat(deletedClusters);
    await setStorageState({ clusters: nextClusters });
  }

  const nudge =
    !existingSheet &&
    shouldNudge(updatedCluster, state.nudgeThreshold, Date.now());

  return {
    matched: true,
    cluster: updatedCluster,
    sheet: existingSheet || null,
    shouldNudge: nudge,
  };
}

async function handleSaveSheet({ clusterClientId, title, bodyMd, tags = [] }) {
  const state = await getStorageState();
  const now = Date.now();

  const existingIdx = state.sheets.findIndex(
    (s) => s.clusterClientId === clusterClientId && !s.deleted
  );

  let savedSheet;
  let nextSheets;

  if (existingIdx >= 0) {
    savedSheet = {
      ...state.sheets[existingIdx],
      title: title.trim(),
      bodyMd: bodyMd.trim(),
      tags,
      updatedAt: now,
      synced: false,
    };
    nextSheets = state.sheets.map((s, i) => (i === existingIdx ? savedSheet : s));
  } else {
    savedSheet = {
      clientId: createClientId(),
      clusterClientId,
      title: title.trim(),
      bodyMd: bodyMd.trim(),
      tags,
      updatedAt: now,
      deleted: false,
      synced: false,
    };
    nextSheets = [...state.sheets, savedSheet];
  }

  const nextClusters = state.clusters.map((c) =>
    c.clientId === clusterClientId
      ? { ...c, status: 'sheeted', updatedAt: now, synced: false }
      : c
  );

  await setStorageState({
    sheets: nextSheets,
    clusters: nextClusters,
  });

  // Trigger immediate sync after saving a sheet (stays queued if offline)
  runSync().catch(() => {});

  return { ok: true, sheet: savedSheet };
}

async function handleSnoozeCluster({ clusterClientId, days = 7 }) {
  const state = await getStorageState();
  const now = Date.now();
  const snoozeUntil = now + days * 24 * 60 * 60 * 1000;

  const nextClusters = state.clusters.map((c) =>
    c.clientId === clusterClientId
      ? { ...c, status: 'snoozed', snoozeUntil, updatedAt: now, synced: false }
      : c
  );

  await setStorageState({ clusters: nextClusters });
  return { ok: true };
}

async function handleIgnoreCluster({ clusterClientId }) {
  const state = await getStorageState();
  const now = Date.now();

  const nextClusters = state.clusters.map((c) =>
    c.clientId === clusterClientId
      ? { ...c, status: 'ignored', updatedAt: now, synced: false }
      : c
  );

  await setStorageState({ clusters: nextClusters });
  return { ok: true };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.tab?.incognito) {
    sendResponse({ skipped: true, reason: 'incognito' });
    return false;
  }

  const dispatch = async () => {
    switch (message?.type) {
      case 'PROCESS_SEARCH':
        return handleProcessSearch(message.payload || {});
      case 'SAVE_SHEET':
        return handleSaveSheet(message.payload || {});
      case 'SNOOZE_CLUSTER':
        return handleSnoozeCluster(message.payload || {});
      case 'IGNORE_CLUSTER':
        return handleIgnoreCluster(message.payload || {});
      case 'AUTH_LOGIN':
        return handleAuth('login', message.payload || {});
      case 'AUTH_REGISTER':
        return handleAuth('register', message.payload || {});
      case 'AUTH_LOGOUT':
        await setStorageState({ auth: null, lastSyncAt: null });
        return { ok: true };
      case 'SYNC_NOW':
        return runSync();
      case 'GET_STATE': {
        const state = await getStorageState();
        return {
          clusters: state.clusters.filter((c) => !c.deleted),
          sheets: state.sheets.filter((s) => !s.deleted),
          paused: state.paused,
          nudgeThreshold: state.nudgeThreshold,
          auth: state.auth,
          lastSyncAt: state.lastSyncAt,
          apiBaseUrl: state.apiBaseUrl,
        };
      }
      case 'TOGGLE_PAUSE': {
        const state = await getStorageState();
        const paused = !state.paused;
        await setStorageState({ paused });
        if (state.auth?.token && !state.auth.tokenExpired) {
          fetch(`${state.apiBaseUrl}/me`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${state.auth.token}`,
            },
            body: JSON.stringify({ paused }),
          }).catch(() => {});
        }
        return { paused };
      }
      case 'DELETE_ALL_LOCAL':
        await clearAllLocalData();
        return { ok: true };
      default:
        return { error: 'Unknown message type' };
    }
  };

  dispatch()
    .then(sendResponse)
    .catch((err) => sendResponse({ error: err?.message || 'Internal error' }));

  return true;
});
