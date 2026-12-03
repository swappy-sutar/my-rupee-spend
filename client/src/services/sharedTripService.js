import { apiClient } from './apiClient';

export function listSharedTrips() {
  return apiClient.get('/shared-trips');
}

export function createSharedTrip(payload) {
  return apiClient.post('/shared-trips', payload);
}

export function getSharedTripDashboard(tripId) {
  return apiClient.get(`/shared-trips/${tripId}`);
}

export function invitePartner(tripId, payload) {
  return apiClient.post(`/shared-trips/${tripId}/invite`, payload);
}

export function joinByInviteToken(inviteToken) {
  return apiClient.post(`/shared-trips/join/${inviteToken}`);
}

export function respondToInvitation(tripId, action) {
  return apiClient.post(`/shared-trips/${tripId}/invitations/respond`, { action });
}

export function createSharedExpense(tripId, payload) {
  return apiClient.post(`/shared-trips/${tripId}/expenses`, payload);
}

export function updateSharedExpense(tripId, expenseId, payload) {
  return apiClient.patch(`/shared-trips/${tripId}/expenses/${expenseId}`, payload);
}

export function deleteSharedExpense(tripId, expenseId) {
  return apiClient.delete(`/shared-trips/${tripId}/expenses/${expenseId}`);
}

export function recordSettlement(tripId, payload) {
  return apiClient.post(`/shared-trips/${tripId}/settlements`, payload, {
    headers: payload.idempotencyKey ? { 'X-Idempotency-Key': payload.idempotencyKey } : undefined,
  });
}
