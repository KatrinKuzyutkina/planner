import { authHeaders, apiFetch } from './http-client';

export async function getSubscriptionInfo() {
  const res = await apiFetch('/subscriptions/me', { headers: { ...authHeaders() } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка загрузки подписки');
  }
  return res.json();
}

export async function purchaseSubscription(planId) {
  const res = await apiFetch('/subscriptions/purchase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ planId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка покупки подписки');
  }
  return res.json();
}

export async function getAdminUsers() {
  const res = await apiFetch('/admin/users', { headers: { ...authHeaders() } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка загрузки пользователей');
  }
  return res.json();
}

export async function updateAdminUserRole(userId, role) {
  const res = await apiFetch(`/admin/users/${userId}/role`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ role }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка смены роли');
  }
  return res.json();
}

export async function getAdminSubscriptionPurchases(limit = 20) {
  const res = await apiFetch(`/admin/subscription-purchases?limit=${limit}`, {
    headers: { ...authHeaders() },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Ошибка загрузки уведомлений');
  }
  return res.json();
}
