const API_URL = 'http://localhost:3001';

// --- Категории задач ---
export async function getCategories() {
  const res = await fetch(`${API_URL}/categories`);
  return res.json();
}
export async function addCategory(category) {
  await fetch(`${API_URL}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(category)
  });
}
export async function deleteCategory(id) {
  await fetch(`${API_URL}/categories/${id}`, { method: 'DELETE' });
}

// --- Категории заметок ---
export async function getNoteCategories() {
  const res = await fetch(`${API_URL}/note-categories`);
  return res.json();
}
export async function addNoteCategory(category) {
  await fetch(`${API_URL}/note-categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(category)
  });
}
export async function deleteNoteCategory(id) {
  await fetch(`${API_URL}/note-categories/${id}`, { method: 'DELETE' });
}

// --- Задачи ---
export async function getTasks() {
  const res = await fetch(`${API_URL}/tasks`);
  return res.json();
}
export async function addTask(task) {
  await fetch(`${API_URL}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task)
  });
}
export async function updateTask(id, task) {
  // completed должен быть явно true/false
  const safeTask = { ...task, completed: typeof task.completed === 'undefined' ? false : !!task.completed };
  const res = await fetch(`${API_URL}/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(safeTask)
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ошибка обновления задачи: ${res.status} ${errText}`);
  }
  return res.json();
}
export async function deleteTask(id) {
  const res = await fetch(`${API_URL}/tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    throw new Error('Ошибка при удалении задачи на сервере');
  }
}

// --- Заметки ---
export async function getNotes() {
  const res = await fetch(`${API_URL}/notes`);
  return res.json();
}
export async function addNote(note) {
  await fetch(`${API_URL}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(note)
  });
}
export async function updateNote(id, note) {
  await fetch(`${API_URL}/notes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(note)
  });
}
export async function deleteNote(id) {
  await fetch(`${API_URL}/notes/${id}`, { method: 'DELETE' });
}

// --- Настройки ---
export async function getSettings() {
  const res = await fetch(`${API_URL}/settings`);
  return res.json();
}
export async function updateSettings(settings) {
  await fetch(`${API_URL}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  });
}

// (Блок аутентификации удалён по запросу)
