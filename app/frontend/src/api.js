const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getState: () => request('/api/state'),
  addTransaction: (txn) =>
    request('/api/transactions', { method: 'POST', body: JSON.stringify(txn) }),
  submitJob: (optionNum) =>
    request(`/api/jobs/${optionNum}`, { method: 'POST' }),
  resetAll: () =>
    request('/api/reset', { method: 'POST' })
};
