import { apiClient } from './apiClient';

export function register(payload) {
  return apiClient.post('/auth/register', payload);
}

export function login(payload) {
  return apiClient.post('/auth/login', payload);
}

export function refreshSession() {
  return apiClient.post('/auth/refresh');
}

export function logout() {
  return apiClient.post('/auth/logout');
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
