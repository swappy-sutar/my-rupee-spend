import { apiClient } from './apiClient';

export function listBudgets() {
  return apiClient.get('/budgets');
}

export function createBudget(payload) {
  return apiClient.post('/budgets', payload);
}

export function updateBudget(id, payload) {
  return apiClient.patch(`/budgets/${id}`, payload);
}

export function deleteBudget(id) {
  return apiClient.delete(`/budgets/${id}`);
}

export function upsertMonthlyBudget(payload) {
  return apiClient.put('/budgets/monthly', payload);
}
