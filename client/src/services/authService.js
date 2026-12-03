import { apiClient, getStoredRefreshToken } from './apiClient';

export function register(payload) {
  return apiClient.post('/auth/register', payload);
}

export function login(payload) {
  return apiClient.post('/auth/login', payload);
}

export function refreshSession() {
  const refreshToken = getStoredRefreshToken();
  return apiClient.post('/auth/refresh', refreshToken ? { refreshToken } : undefined);
}

export function logout() {
  const refreshToken = getStoredRefreshToken();
  return apiClient.post('/auth/logout', refreshToken ? { refreshToken } : undefined);
}

export function logoutAll() {
  return apiClient.post('/auth/logout-all');
}

export function getCurrentProfile() {
  return apiClient.get('/users/me');
}

export function updateCurrentProfile(payload) {
  return apiClient.patch('/users/me', payload);
}

export function changeUserPassword(payload) {
  return apiClient.patch('/users/me/password', payload);
}
