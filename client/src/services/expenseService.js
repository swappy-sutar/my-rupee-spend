import { apiClient } from './apiClient';

export function listExpenses(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  return apiClient.get('/expenses', { params: cleanParams });
}

export function getExpenseById(id) {
  return apiClient.get(`/expenses/${id}`);
}

export function createExpense(payload) {
  return apiClient.post('/expenses', payload);
}

export function updateExpense(id, payload) {
  return apiClient.patch(`/expenses/${id}`, payload);
}

export function deleteExpense(id) {
  return apiClient.delete(`/expenses/${id}`);
}
