export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export function getToken() {
  try { return localStorage.getItem('token'); } catch (_) { return null; }
}

export function setToken(token) {
  localStorage.setItem('token', token || '');
}

export function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function logout() {
  setToken('');
}

async function parseError(res, fallback) {
  let msg = fallback;
  try {
    const err = await res.json();
    msg = err?.message || msg;
  } catch (_) {
    try { msg = await res.text(); } catch (_2) {}
  }
  throw new Error(msg);
}

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, options);
  return res;
}

export { parseError };
