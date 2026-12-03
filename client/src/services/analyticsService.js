import { apiClient } from './apiClient';

export function getDashboardAnalytics(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  return apiClient.get('/analytics/dashboard', { params: cleanParams });
}
