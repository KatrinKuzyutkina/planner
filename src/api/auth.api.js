import { authHeaders, setToken, parseError, apiFetch } from './http-client';

export async function register(username, password) {
  const res = await apiFetch('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) await parseError(res, 'Ошибка регистрации');
  const data = await res.json();
  if (data.token) setToken(data.token);
  return data;
}

export async function login(username, password) {
  const res = await apiFetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) await parseError(res, 'Ошибка входа');
  const data = await res.json();
  if (data.token) setToken(data.token);
  return data;
}

export async function getMe() {
  const res = await apiFetch('/auth/me', { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('unauthorized');
  return res.json();
}

export async function updateUser(data) {
  const res = await apiFetch('/auth/me', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка' }));
    throw new Error(txt?.message || 'Ошибка');
  }
  return res.json();
}

export async function getTelegramLink() {
  const res = await apiFetch('/auth/telegram-link', { headers: { ...authHeaders() } });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка' }));
    throw new Error(txt?.message || 'Ошибка');
  }
  return res.json();
}
