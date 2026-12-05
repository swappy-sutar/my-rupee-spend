import { apiClient } from './apiClient';

export function listHabitRecords(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  return apiClient.get('/personal-habits/records', { params: cleanParams });
}

export function createHabitRecord(payload) {
  return apiClient.post('/personal-habits/records', payload);
}

export function updateHabitRecord(id, payload) {
  return apiClient.patch(`/personal-habits/records/${id}`, payload);
}

export function deleteHabitRecord(id) {
  return apiClient.delete(`/personal-habits/records/${id}`);
}

export function getHabitStatistics(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  return apiClient.get('/personal-habits/statistics', { params: cleanParams });
}
