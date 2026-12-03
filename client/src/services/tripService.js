import { apiClient } from './apiClient';

export function getTravelHistory() {
  return apiClient.get('/trips/history');
}

export function listTrips(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  return apiClient.get('/trips', { params: cleanParams });
}

export function getTripById(tripId) {
  return apiClient.get(`/trips/${tripId}`);
}

export function createTrip(payload) {
  return apiClient.post('/trips', payload);
}

export function updateTrip(tripId, payload) {
  return apiClient.patch(`/trips/${tripId}`, payload);
}

export function deleteTrip(tripId) {
  return apiClient.delete(`/trips/${tripId}`);
}

export function listTripActivities(tripId) {
  return apiClient.get(`/trips/${tripId}/activities`);
}

export function createTripActivity(tripId, payload) {
  return apiClient.post(`/trips/${tripId}/activities`, payload);
}

export function updateTripActivity(tripId, activityId, payload) {
  return apiClient.patch(`/trips/${tripId}/activities/${activityId}`, payload);
}

export function deleteTripActivity(tripId, activityId) {
  return apiClient.delete(`/trips/${tripId}/activities/${activityId}`);
}

export function listTripExpenses(tripId) {
  return apiClient.get(`/trips/${tripId}/expenses`);
}

export function createTripExpense(tripId, payload) {
  return apiClient.post(`/trips/${tripId}/expenses`, payload);
}

export function linkTripExpense(tripId, expenseId) {
  return apiClient.post(`/trips/${tripId}/expenses/link`, { expenseId });
}

export function unlinkTripExpense(tripId, expenseId) {
  return apiClient.delete(`/trips/${tripId}/expenses/${expenseId}/unlink`);
}
