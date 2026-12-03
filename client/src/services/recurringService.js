import { apiClient } from './apiClient';

export function listRecurringExpenses() {
  return apiClient.get('/recurring-expenses');
}

export function createRecurringExpense(payload) {
  return apiClient.post('/recurring-expenses', payload);
}

export function updateRecurringExpense(id, payload) {
  return apiClient.patch(`/recurring-expenses/${id}`, payload);
}

export function deleteRecurringExpense(id) {
  return apiClient.delete(`/recurring-expenses/${id}`);
}

export function processDueRecurring() {
  return apiClient.post('/recurring-expenses/process');
}
