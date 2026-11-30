import { authHeaders, apiFetch } from './http-client';

export async function getFinanceCategories() {
  const res = await apiFetch('/finance/categories', { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении категорий');
  return res.json();
}

export async function addFinanceCategory(category) {
  const res = await apiFetch('/finance/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category),
  });
  if (!res.ok) throw new Error('Ошибка при добавлении категории');
  return res.json();
}

export async function updateFinanceCategory(id, category) {
  const res = await apiFetch(`/finance/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(category),
  });
  if (!res.ok) throw new Error('Ошибка при обновлении категории');
  return res.json();
}

export async function deleteFinanceCategory(id) {
  const res = await apiFetch(`/finance/categories/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error('Ошибка при удалении категории');
  return res.json();
}

export async function getFinanceOperations() {
  const res = await apiFetch('/finance/operations', { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Ошибка при получении операций');
  return res.json();
}

export async function addFinanceOperation(operation) {
  const res = await apiFetch('/finance/operations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(operation),
  });
  if (!res.ok) throw new Error('Ошибка при добавлении операции');
  return res.json();
}

export async function updateFinanceOperation(id, operation) {
  const res = await apiFetch(`/finance/operations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(operation),
  });
  if (!res.ok) throw new Error('Ошибка при обновлении операции');
  return res.json();
}

export async function deleteFinanceOperation(id) {
  const res = await apiFetch(`/finance/operations/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error('Ошибка при удалении операции');
  return res.json();
}
