import { authHeaders, apiFetch } from './http-client';

export async function getCategories() {
  const res = await apiFetch('/categories', { headers: { ...authHeaders() } });
  return res.json();
}

export async function addCategory(category) {
  const res = await apiFetch('/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.message || 'Ошибка при добавлении категории');
  }
  return res.json();
}

export async function deleteCategory(id) {
  const res = await apiFetch(`/categories/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка при удалении категории' }));
    throw new Error(txt?.message || 'Ошибка при удалении категории');
  }
}

export async function getNoteCategories() {
  const res = await apiFetch('/note-categories', { headers: { ...authHeaders() } });
  return res.json();
}

export async function addNoteCategory(category) {
  const res = await apiFetch('/note-categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.message || 'Ошибка при добавлении категории');
  }
  return res.json();
}

export async function deleteNoteCategory(id) {
  const res = await apiFetch(`/note-categories/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка при удалении категории' }));
    throw new Error(txt?.message || 'Ошибка при удалении категории');
  }
}
