import { authHeaders, apiFetch } from './http-client';

export async function getNotes() {
  const res = await apiFetch('/notes', { headers: { ...authHeaders() } });
  return res.json();
}

export async function addNote(note) {
  await apiFetch('/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(note),
  });
}

export async function updateNote(id, note) {
  await apiFetch(`/notes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(note),
  });
}

export async function deleteNote(id) {
  await apiFetch(`/notes/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
}
