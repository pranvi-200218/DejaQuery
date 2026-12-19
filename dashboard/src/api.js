const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export function getStoredToken() {
  return localStorage.getItem('dejaquery_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('dejaquery_token', token);
  } else {
    localStorage.removeItem('dejaquery_token');
  }
}

function handleUnauthorized() {
  setStoredToken(null);
  window.dispatchEvent(new Event('dejaquery:unauthorized'));
  const err = new Error('Session expired. Please log in again.');
  err.status = 401;
  return err;
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `Cannot reach backend server at ${API_BASE}. Make sure the server is running.`
    );
  }

  if (res.status === 401) {
    throw handleUnauthorized();
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return res.json();
}

export const api = {
  register: (email, password) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getClusters: () => request('/clusters?sort=count'),
  patchCluster: (id, payload) =>
    request(`/clusters/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getSheets: () => request('/sheets'),
  createSheet: (payload) =>
    request('/sheets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSheet: (id, payload) =>
    request(`/sheets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteSheet: (id) => request(`/sheets/${id}`, { method: 'DELETE' }),
  getWeeklyStats: () => request('/stats/weekly'),
  getMe: () => request('/me'),
  updateMe: (payload) =>
    request('/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteMe: () => request('/me', { method: 'DELETE' }),
  exportJson: () => request('/export'),
  exportZipBlob: async () => {
    const token = getStoredToken();
    let res;
    try {
      res = await fetch(`${API_BASE}/export?format=zip`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      throw new Error(
        `Cannot reach backend server at ${API_BASE}. Make sure the server is running.`
      );
    }
    if (res.status === 401) {
      throw handleUnauthorized();
    }
    if (!res.ok) throw new Error('ZIP export failed');
    return res.blob();
  },
};
