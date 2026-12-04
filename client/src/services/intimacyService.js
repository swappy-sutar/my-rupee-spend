import { apiClient } from './apiClient';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
}

export function createIntimacyRecord(payload) {
  return apiClient.post('/intimacy/records', payload);
}

export function listIntimacyRecords(params = {}) {
  return apiClient.get('/intimacy/records', { params: cleanParams(params) });
}

export function getIntimacyRecordById(id) {
  return apiClient.get(`/intimacy/records/${id}`);
}

export function updateIntimacyRecord(id, payload) {
  return apiClient.patch(`/intimacy/records/${id}`, payload);
}

export function deleteIntimacyRecord(id) {
  return apiClient.delete(`/intimacy/records/${id}`);
}

export function deleteAllPersonalIntimacyRecords() {
  return apiClient.delete('/intimacy/records');
}

export function toggleIntimacySharing(id, payload) {
  return apiClient.patch(`/intimacy/records/${id}/sharing`, payload);
}

export function submitIntimacyPartnerReview(id, payload) {
  return apiClient.patch(`/intimacy/records/${id}/review`, payload);
}

export function getIntimacyCalendar({ month, year }) {
  return apiClient.get('/intimacy/calendar', { params: { month, year } });
}

export function getIntimacyStatistics(params = {}) {
  return apiClient.get('/intimacy/statistics', { params: cleanParams(params) });
}

export function getIntimacyPrivacySettings() {
  return apiClient.get('/intimacy/privacy');
}

export function updateIntimacyConsent(payload) {
  return apiClient.patch('/intimacy/privacy/consent', payload);
}

export function purgeSharedIntimacyRecords() {
  return apiClient.delete('/intimacy/privacy/shared-records');
}
