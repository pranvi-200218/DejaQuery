const DEFAULT_STATE = {
  clusters: [],
  sheets: [],
  paused: false,
  nudgeThreshold: 5,
  domainDenylist: [],
  apiBaseUrl: import.meta.env?.VITE_API_URL || 'http://localhost:4000',
  auth: null, // { token, email, tokenExpired }
  lastSyncAt: null,
};

export async function getStorageState() {
  const data = await chrome.storage.local.get(Object.keys(DEFAULT_STATE));
  return {
    ...DEFAULT_STATE,
    ...data,
    clusters: Array.isArray(data.clusters) ? data.clusters : [],
    sheets: Array.isArray(data.sheets) ? data.sheets : [],
  };
}

export async function setStorageState(patch) {
  await chrome.storage.local.set(patch);
}

export async function clearAllLocalData() {
  await chrome.storage.local.clear();
  await chrome.storage.local.set(DEFAULT_STATE);
}
