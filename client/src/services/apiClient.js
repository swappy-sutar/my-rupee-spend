import axios from 'axios';
import { APP_CONFIG } from '../constants/appConfig';

let authCallbacks = {
  getAccessToken: () => null,
  onRefreshSuccess: () => {},
  onAuthFailure: () => {},
};

let refreshPromise = null;

export function registerAuthCallbacks(callbacks) {
  authCallbacks = { ...authCallbacks, ...callbacks };
}

export const apiClient = axios.create({
  baseURL: APP_CONFIG.apiBaseUrl,
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = authCallbacks.getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function normalizeApiError(error) {
  return (
    error.response?.data?.error || {
      code: 'NETWORK_ERROR',
      message: error.message || 'Unable to reach my₹spend API',
    }
  );
}

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';

    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${APP_CONFIG.apiBaseUrl}/auth/refresh`, null, { withCredentials: true })
            .then((res) => res.data.data)
            .finally(() => {
              refreshPromise = null;
            });
        }

        const sessionData = await refreshPromise;
        authCallbacks.onRefreshSuccess(sessionData);
        originalRequest.headers.Authorization = `Bearer ${sessionData.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        authCallbacks.onAuthFailure();
        return Promise.reject(normalizeApiError(refreshError));
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);
