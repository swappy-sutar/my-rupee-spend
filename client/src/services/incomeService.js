import { apiClient } from './apiClient';

export function createIncome(payload) {
  return apiClient.post('/incomes', payload);
}
