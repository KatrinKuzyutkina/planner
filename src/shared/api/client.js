export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export function getToken() {
  try { return localStorage.getItem('token'); } catch (_) { return null; }
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function setToken(token) {
  localStorage.setItem('token', token || '');
}

// --- Аутентификация ---
export async function register(username, password) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    let msg = 'Ошибка регистрации';
    try {
      const err = await res.json();
      msg = err?.message || msg;
    } catch (_) {
      msg = await res.text();
    }
    throw new Error(msg);
  }
  const data = await res.json();
  if (data.token) setToken(data.token);
  return data;
}

export async function login(username, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    let msg = 'Ошибка входа';
    try {
      const err = await res.json();
      msg = err?.message || msg;
    } catch (_) {
      msg = await res.text();
    }
    throw new Error(msg);
  }
  const data = await res.json();
  if (data.token) setToken(data.token);
  return data;
}

export async function getMe() {
  const res = await fetch(`${API_URL}/auth/me`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('unauthorized');
  return res.json();
}

export async function getSubscriptionInfo() {
  const res = await fetch(`${API_URL}/subscriptions/me`, { headers: { ...authHeaders() } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка загрузки подписки');
  }
  return res.json();
}

export async function purchaseSubscription(planId) {
  const res = await fetch(`${API_URL}/subscriptions/purchase`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ planId })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка покупки подписки');
  }
  return res.json();
}

export async function getAdminUsers() {
  const res = await fetch(`${API_URL}/admin/users`, { headers: { ...authHeaders() } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка загрузки пользователей');
  }
  return res.json();
}

export async function updateAdminUserRole(userId, role) {
  const res = await fetch(`${API_URL}/admin/users/${userId}/role`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ role })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка смены роли');
  }
  return res.json();
}

export async function getAdminSubscriptionPurchases(limit = 20) {
  const res = await fetch(`${API_URL}/admin/subscription-purchases?limit=${limit}`, {
    headers: { ...authHeaders() }
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка загрузки уведомлений');
  }
  return res.json();
}

export function logout() {
  setToken('');
}

export async function updateUser(data) {
  const res = await fetch(`${API_URL}/auth/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка' }));
    throw new Error(txt?.message || 'Ошибка');
  }
  return res.json();
}

export async function getTelegramLink() {
  const res = await fetch(`${API_URL}/auth/telegram-link`, { headers: { ...authHeaders() } });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка' }));
    throw new Error(txt?.message || 'Ошибка');
  }
  return res.json();
}

// --- Категории задач ---
export async function getCategories() {
  const res = await fetch(`${API_URL}/categories`, { headers: { ...authHeaders() } });
  return res.json();
}
export async function addCategory(category) {
  const res = await fetch(`${API_URL}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category)
  });
  if (!res.ok) {
    let errMsg = 'Ошибка при добавлении категории';
    try {
      const data = await res.json();
      errMsg = data?.message || errMsg;
    } catch (e) {
      // не смогли распарсить JSON
    }
    throw new Error(errMsg);
  }
  return res.json();
}
export async function deleteCategory(id) {
  const res = await fetch(`${API_URL}/categories/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка при удалении категории' }));
    throw new Error(txt?.message || 'Ошибка при удалении категории');
  }
}

// --- Категории заметок ---
export async function getNoteCategories() {
  const res = await fetch(`${API_URL}/note-categories`, { headers: { ...authHeaders() } });
  return res.json();
}
export async function addNoteCategory(category) {
  const res = await fetch(`${API_URL}/note-categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category)
  });
  if (!res.ok) {
    let errMsg = 'Ошибка при добавлении категории';
    try {
      const data = await res.json();
      errMsg = data?.message || errMsg;
    } catch (e) {
      // не смогли распарсить JSON
    }
    throw new Error(errMsg);
  }
  return res.json();
}
export async function deleteNoteCategory(id) {
  const res = await fetch(`${API_URL}/note-categories/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
  if (!res.ok) {
    const txt = await res.json().catch(() => ({ message: 'Ошибка при удалении категории' }));
    throw new Error(txt?.message || 'Ошибка при удалении категории');
  }
}

// --- Задачи ---
export async function getTasks() {
  const res = await fetch(`${API_URL}/tasks`, { headers: { ...authHeaders() } });
  return res.json();
}
export async function addTask(task) {
  await fetch(`${API_URL}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(task)
  });
}
export async function updateTask(id, task) {
  // completed должен быть явно true/false
  const safeTask = { ...task, completed: typeof task.completed === 'undefined' ? false : !!task.completed };
  const res = await fetch(`${API_URL}/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(safeTask)
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ошибка обновления задачи: ${res.status} ${errText}`);
  }
  return res.json();
}
export async function deleteTask(id) {
  const res = await fetch(`${API_URL}/tasks/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
  if (!res.ok) {
    throw new Error('Ошибка при удалении задачи на сервере');
  }
}

// --- Заметки ---
export async function getNotes() {
  const res = await fetch(`${API_URL}/notes`, { headers: { ...authHeaders() } });
  return res.json();
}
export async function addNote(note) {
  // note should include { title?, text, category }
  await fetch(`${API_URL}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(note)
  });
}
export async function updateNote(id, note) {
  // note may include { title?, text, category }
  await fetch(`${API_URL}/notes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(note)
  });
}
export async function deleteNote(id) {
  await fetch(`${API_URL}/notes/${id}`, { method: 'DELETE', headers: { ...authHeaders() } });
}

// --- Настройки ---
export async function getSettings() {
  const res = await fetch(`${API_URL}/settings`, { headers: { ...authHeaders() } });
  return res.json();
}
export async function updateSettings(settings) {
  await fetch(`${API_URL}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(settings)
  });
}

// --- Финансы ---
export async function getFinanceCategories() {
  const res = await fetch(`${API_URL}/finance/categories`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении категорий');
  return res.json();
}

export async function addFinanceCategory(category) {
  const res = await fetch(`${API_URL}/finance/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category)
  });
  if (!res.ok) throw new Error('Ошибка при добавлении категории');
  return res.json();
}

export async function updateFinanceCategory(id, category) {
  const res = await fetch(`${API_URL}/finance/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category)
  });
  if (!res.ok) throw new Error('Ошибка при обновлении категории');
  return res.json();
}

export async function deleteFinanceCategory(id) {
  const res = await fetch(`${API_URL}/finance/categories/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Ошибка при удалении категории');
  return res.json();
}

export async function getFinanceOperations() {
  const res = await fetch(`${API_URL}/finance/operations`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении операций');
  return res.json();
}

export async function addFinanceOperation(operation) {
  const res = await fetch(`${API_URL}/finance/operations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(operation)
  });
  if (!res.ok) throw new Error('Ошибка при добавлении операции');
  return res.json();
}

export async function updateFinanceOperation(id, operation) {
  const res = await fetch(`${API_URL}/finance/operations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(operation)
  });
  if (!res.ok) throw new Error('Ошибка при обновлении операции');
  return res.json();
}

export async function deleteFinanceOperation(id) {
  const res = await fetch(`${API_URL}/finance/operations/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Ошибка при удалении операции');
  return res.json();
}

// --- Проекты ---
export async function getProjects() {
  const res = await fetch(`${API_URL}/projects`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении проектов');
  return res.json();
}

export async function addProject(project) {
  const res = await fetch(`${API_URL}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(project)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => {});
    throw new Error(err?.message || 'Ошибка при создании проекта');
  }
  return res.json();
}

export async function updateProject(id, project) {
  const res = await fetch(`${API_URL}/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(project)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => {});
    throw new Error(err?.message || 'Ошибка при обновлении проекта');
  }
  return res.json();
}

export async function deleteProject(id) {
  const res = await fetch(`${API_URL}/projects/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  });
  if (!res.ok) {
    const err = await res.json().catch(() => {});
    throw new Error(err?.message || 'Ошибка при удалении проекта');
  }
  return res.json();
}

export async function getProjectDetails(id) {
  const res = await fetch(`${API_URL}/projects/${id}/details`, { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении деталей проекта');
  return res.json();
}

export async function addTaskToProject(projectId, task) {
  const res = await fetch(`${API_URL}/projects/${projectId}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(task)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => {});
    throw new Error(err?.message || 'Ошибка при добавлении задачи в проект');
  }
  return res.json();
}

export async function addFinanceToProject(projectId, finance) {
  const res = await fetch(`${API_URL}/projects/${projectId}/finance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(finance)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => {});
    throw new Error(err?.message || 'Ошибка при добавлении финансов в проект');
  }
  return res.json();
}

export async function addNoteToProject(projectId, note) {
  const res = await fetch(`${API_URL}/projects/${projectId}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(note)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => {});
    throw new Error(err?.message || 'Ошибка при добавлении заметки в проект');
  }
  return res.json();
}

export async function askAssistant(payload) {
  const res = await fetch(`${API_URL}/ai/assistant`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload || {})
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при обращении к AI-помощнику');
  }

  return res.json();
}

export async function getAssistantHistory({ projectId, sessionId } = {}) {
  const params = new URLSearchParams();
  if (typeof projectId === 'number') params.set('projectId', String(projectId));
  if (typeof sessionId === 'number') params.set('sessionId', String(sessionId));
  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${API_URL}/ai/assistant/history${query}`, {
    method: 'GET',
    headers: { ...authHeaders() }
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при загрузке истории AI-помощника');
  }

  return res.json();
}

export async function getAssistantSessions(projectId) {
  const query = typeof projectId === 'number' ? `?projectId=${projectId}` : '';
  const res = await fetch(`${API_URL}/ai/assistant/sessions${query}`, {
    method: 'GET',
    headers: { ...authHeaders() }
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при загрузке чатов AI-помощника');
  }

  return res.json();
}

export async function createAssistantSession({ projectId, title } = {}) {
  const res = await fetch(`${API_URL}/ai/assistant/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({
      projectId: typeof projectId === 'number' ? projectId : null,
      title: title || ''
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при создании нового чата');
  }

  return res.json();
}

