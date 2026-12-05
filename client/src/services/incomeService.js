import { apiClient } from './apiClient';

export function createIncome(payload) {
  return apiClient.post('/incomes', payload);
}

export function updateIncome(id, payload) {
  return apiClient.patch(`/incomes/${id}`, payload);
}

export function deleteIncome(id) {
  return apiClient.delete(`/incomes/${id}`);
}
