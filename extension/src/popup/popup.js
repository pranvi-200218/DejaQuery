const clusterCountEl = document.getElementById('cluster-count');
const sheetCountEl = document.getElementById('sheet-count');
const statusPillEl = document.getElementById('status-pill');
const pauseBtn = document.getElementById('pause-btn');
const deleteBtn = document.getElementById('delete-btn');
const syncSectionEl = document.getElementById('sync-section');
const statusMsgEl = document.getElementById('status-msg');

function renderAuthSection(state) {
  const auth = state.auth;
  const expired = Boolean(auth?.tokenExpired);

  if (auth?.token && !expired) {
    const lastSyncText = state.lastSyncAt
      ? new Date(state.lastSyncAt).toLocaleTimeString()
      : 'Never';
    syncSectionEl.innerHTML = `
      <div class="card-title">Cloud Sync</div>
      <div class="meta">Signed in as <strong id="auth-email-text"></strong></div>
      <div class="meta" id="last-sync-text"></div>
      <div class="btn-row">
        <button id="sync-now-btn" class="btn-primary">Sync now</button>
        <button id="logout-btn" class="btn-secondary">Log out</button>
      </div>
    `;
    document.getElementById('auth-email-text').textContent = auth.email || '';
    document.getElementById('last-sync-text').textContent = `Last synced: ${lastSyncText}`;

    document.getElementById('sync-now-btn').addEventListener('click', async () => {
      statusMsgEl.textContent = 'Syncing...';
      const res = await chrome.runtime.sendMessage({ type: 'SYNC_NOW' });
      if (res?.tokenExpired) {
        statusMsgEl.textContent = 'Please log in again.';
      } else if (res?.offline) {
        statusMsgEl.textContent = 'Offline: changes queued locally.';
      } else if (res?.ok) {
        statusMsgEl.textContent = 'Synced successfully.';
      } else {
        statusMsgEl.textContent = 'Sync failed.';
      }
      await refresh();
    });

    document.getElementById('logout-btn').addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'AUTH_LOGOUT' });
      statusMsgEl.textContent = 'Logged out.';
      await refresh();
    });
    return;
  }

  syncSectionEl.innerHTML = `
    <div class="card-title">Sync Account (Optional)</div>
    ${expired ? '<div class="banner-warn">Please log in again</div>' : ''}
    <form id="auth-form">
      <input id="email-input" type="email" placeholder="Email" />
      <input id="password-input" type="password" placeholder="Password (min 6 chars)" />
      <div class="btn-row">
        <button id="login-btn" type="submit" class="btn-primary">Log in</button>
        <button id="register-btn" type="button" class="btn-secondary">Register</button>
      </div>
    </form>
  `;
  document.getElementById('email-input').value = auth?.email || '';

  async function submitAuth(type) {
    const email = document.getElementById('email-input').value.trim();
    const password = document.getElementById('password-input').value;
    if (!email || !password) {
      statusMsgEl.textContent = 'Enter email and password.';
      return;
    }
    statusMsgEl.textContent = type === 'AUTH_LOGIN' ? 'Logging in...' : 'Registering...';
    const res = await chrome.runtime.sendMessage({
      type,
      payload: { email, password },
    });
    if (!res?.ok) {
      statusMsgEl.textContent = res?.error || 'Authentication failed.';
    } else {
      statusMsgEl.textContent = 'Connected & synced.';
    }
    await refresh();
  }

  document.getElementById('auth-form').addEventListener('submit', (e) => {
    e.preventDefault();
    submitAuth('AUTH_LOGIN');
  });
  document
    .getElementById('register-btn')
    .addEventListener('click', () => submitAuth('AUTH_REGISTER'));
}

async function refresh() {
  const state = await chrome.runtime.sendMessage({ type: 'GET_STATE' });
  if (!state) return;

  clusterCountEl.textContent = String(state.clusters?.length || 0);
  sheetCountEl.textContent = String(state.sheets?.length || 0);

  if (state.paused) {
    statusPillEl.textContent = 'Paused';
    statusPillEl.style.background = '#f3e2e0';
    statusPillEl.style.color = '#8b2e24';
    pauseBtn.textContent = 'Resume';
  } else {
    statusPillEl.textContent = 'Active';
    statusPillEl.style.background = '#e2e9df';
    statusPillEl.style.color = '#3b5249';
    pauseBtn.textContent = 'Pause';
  }

  renderAuthSection(state);
}

pauseBtn.addEventListener('click', async () => {
  pauseBtn.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: 'TOGGLE_PAUSE' });
    await refresh();
  } catch {
    statusMsgEl.textContent = 'Could not update tracking state.';
  } finally {
    pauseBtn.disabled = false;
  }
});

deleteBtn.addEventListener('click', async () => {
  deleteBtn.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: 'DELETE_ALL_LOCAL' });
    statusMsgEl.textContent = 'All local data cleared.';
    await refresh();
  } catch {
    statusMsgEl.textContent = 'Could not clear local data.';
  } finally {
    deleteBtn.disabled = false;
  }
});

refresh();
