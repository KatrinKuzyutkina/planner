import { authHeaders, apiFetch } from './http-client';

export async function askAssistant(payload) {
  const res = await apiFetch('/ai/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload || {}),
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
  const res = await apiFetch(`/ai/assistant/history${query}`, {
    method: 'GET',
    headers: { ...authHeaders() },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при загрузке истории AI-помощника');
  }
  return res.json();
}

export async function getAssistantSessions(projectId) {
  const query = typeof projectId === 'number' ? `?projectId=${projectId}` : '';
  const res = await apiFetch(`/ai/assistant/sessions${query}`, {
    method: 'GET',
    headers: { ...authHeaders() },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при загрузке чатов AI-помощника');
  }
  return res.json();
}

export async function createAssistantSession({ projectId, title } = {}) {
  const res = await apiFetch('/ai/assistant/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({
      projectId: typeof projectId === 'number' ? projectId : null,
      title: title || '',
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка при создании нового чата');
  }
  return res.json();
}
