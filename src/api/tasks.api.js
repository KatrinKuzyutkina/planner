import { authHeaders, apiFetch } from './http-client';

export async function getTasks() {
  const res = await apiFetch('/tasks', { headers: { ...authHeaders() } });
  return res.json();
}

export async function addTask(task) {
  await apiFetch('/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(task),
  });
}

export async function updateTask(id, task) {
  const safeTask = { ...task, completed: typeof task.completed === 'undefined' ? false : !!task.completed };
  const res = await apiFetch(`/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(safeTask),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ошибка обновления задачи: ${res.status} ${errText}`);
  }
  return res.json();
}

export async function deleteTask(id) {
  const res = await apiFetch(`/tasks/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при удалении задачи на сервере');
}
