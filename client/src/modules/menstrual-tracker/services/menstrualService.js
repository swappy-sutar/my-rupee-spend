import { apiClient } from '../../../services/apiClient';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );
}

export function getMenstrualDashboard() {
  return apiClient.get('/menstrual-tracker/dashboard');
}

export function getMenstrualCalendar(params = {}) {
  return apiClient.get('/menstrual-tracker/calendar', { params: cleanParams(params) });
}

export function getMenstrualInsights() {
  return apiClient.get('/menstrual-tracker/insights');
}

export function listPeriods(params = {}) {
  return apiClient.get('/menstrual-tracker/periods', { params: cleanParams(params) });
}

export function getPeriodById(id) {
  return apiClient.get(`/menstrual-tracker/periods/${id}`);
}

export function createPeriod(payload) {
  return apiClient.post('/menstrual-tracker/periods', payload);
}

export function updatePeriod(id, payload) {
  return apiClient.patch(`/menstrual-tracker/periods/${id}`, payload);
}

export function deletePeriod(id) {
  return apiClient.delete(`/menstrual-tracker/periods/${id}`);
}

export function listSymptoms(params = {}) {
  return apiClient.get('/menstrual-tracker/symptoms', { params: cleanParams(params) });
}

export function upsertSymptom(payload) {
  return apiClient.post('/menstrual-tracker/symptoms', payload);
}

export function updateSymptom(id, payload) {
  return apiClient.patch(`/menstrual-tracker/symptoms/${id}`, payload);
}

export function deleteSymptom(id) {
  return apiClient.delete(`/menstrual-tracker/symptoms/${id}`);
}
