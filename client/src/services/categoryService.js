import { apiClient } from './apiClient';

export function listCategories(params = {}) {
  return apiClient.get('/categories', { params });
}

export function getCategorySpending(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  return apiClient.get('/categories/spending', { params: cleanParams });
}

export function createCategory(payload) {
  return apiClient.post('/categories', payload);
}

export function updateCategory(id, payload) {
  return apiClient.patch(`/categories/${id}`, payload);
}

export function deleteCategory(id, reassignToCategoryId = null) {
  const params = reassignToCategoryId ? { reassignToCategoryId } : undefined;
  return apiClient.delete(`/categories/${id}`, { params });
}
