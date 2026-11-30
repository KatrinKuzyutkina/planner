import { authHeaders, apiFetch } from './http-client';

export async function getSettings() {
  const res = await apiFetch('/settings', { headers: { ...authHeaders() } });
  return res.json();
}

export async function updateSettings(settings) {
  await apiFetch('/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(settings),
  });
}
