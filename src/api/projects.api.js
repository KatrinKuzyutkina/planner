import { authHeaders, apiFetch } from './http-client';

export async function getProjects() {
  const res = await apiFetch('/projects', { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении проектов');
  return res.json();
}

export async function addProject(project) {
  const res = await apiFetch('/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(project),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при создании проекта');
  }
  return res.json();
}

export async function updateProject(id, project) {
  const res = await apiFetch(`/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(project),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при обновлении проекта');
  }
  return res.json();
}

export async function deleteProject(id) {
  const res = await apiFetch(`/projects/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при удалении проекта');
  }
  return res.json();
}

export async function getProjectDetails(id) {
  const res = await apiFetch(`/projects/${id}/details`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении деталей проекта');
  return res.json();
}

export async function addTaskToProject(projectId, task) {
  const res = await apiFetch(`/projects/${projectId}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(task),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при добавлении задачи в проект');
  }
  return res.json();
}

export async function addFinanceToProject(projectId, finance) {
  const res = await apiFetch(`/projects/${projectId}/finance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(finance),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при добавлении финансов в проект');
  }
  return res.json();
}

export async function addNoteToProject(projectId, note) {
  const res = await apiFetch(`/projects/${projectId}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(note),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при добавлении заметки в проект');
  }
  return res.json();
}
