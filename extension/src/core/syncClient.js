/**
 * Pure sync coordinator that merges unsynced local clusters/sheets with
 * the backend /sync endpoint using last-write-wins on updatedAt.
 */
export function mergeByClientId(localItems, serverItems) {
  const map = new Map();

  for (const item of localItems) {
    map.set(item.clientId, { ...item, synced: true });
  }

  for (const serverItem of serverItems) {
    const local = map.get(serverItem.clientId);
    const serverUpdated = new Date(serverItem.updatedAt).getTime();
    const localUpdated = local ? new Date(local.updatedAt).getTime() : -1;

    if (!local || serverUpdated >= localUpdated) {
      map.set(serverItem.clientId, {
        ...serverItem,
        lastSeen: serverItem.lastSeen
          ? new Date(serverItem.lastSeen).getTime()
          : null,
        snoozeUntil: serverItem.snoozeUntil
          ? new Date(serverItem.snoozeUntil).getTime()
          : null,
        updatedAt: serverUpdated,
        synced: true,
      });
    }
  }

  return Array.from(map.values());
}

export async function performSync(state, fetchImpl = globalThis.fetch) {
  if (!state?.auth?.token || state.auth.tokenExpired) {
    return { skipped: true, reason: 'unauthenticated' };
  }

  const unsyncedClusters = state.clusters.filter((c) => !c.synced);
  const unsyncedSheets = state.sheets.filter((s) => !s.synced);

  let response;
  try {
    response = await fetchImpl(`${state.apiBaseUrl}/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.auth.token}`,
      },
      body: JSON.stringify({
        clusters: unsyncedClusters,
        sheets: unsyncedSheets,
        lastSyncAt: state.lastSyncAt,
      }),
    });
  } catch {
    // Offline or unreachable: keep items queued with synced: false
    return { ok: false, offline: true };
  }

  if (response.status === 401) {
    return {
      ok: false,
      tokenExpired: true,
      auth: { ...state.auth, tokenExpired: true },
    };
  }

  if (!response.ok) {
    return { ok: false, status: response.status };
  }

  const data = await response.json();
  const mergedClusters = mergeByClientId(state.clusters, data.clusters || []);
  const mergedSheets = mergeByClientId(state.sheets, data.sheets || []);

  return {
    ok: true,
    clusters: mergedClusters,
    sheets: mergedSheets,
    settings: data.settings || null,
    lastSyncAt: data.serverTime,
  };
}
