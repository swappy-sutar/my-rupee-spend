import axios from 'axios';
import { APP_CONFIG } from '../constants/appConfig';
import { getCachedValue, setCachedValue } from '../utils/offlineDb';

const REFRESH_TOKEN_STORAGE_KEY = 'sw-refresh-token';
const SESSION_MARKER_KEY = 'sw-has-session';
const SESSION_STORAGE_KEY = 'sw-auth-session';

export function hasStoredSessionMarker() {
  try {
    return (
      Boolean(window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)) ||
      window.localStorage.getItem(SESSION_MARKER_KEY) === '1'
    );
  } catch {
    return false;
  }
}

export function getStoredRefreshToken() {
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setStoredRefreshToken(token) {
  try {
    if (typeof token === 'string' && token.length > 0) {
      window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
      window.localStorage.setItem(SESSION_MARKER_KEY, '1');
    } else if (token) {
      window.localStorage.setItem(SESSION_MARKER_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredRefreshToken() {
  try {
    window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(SESSION_MARKER_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getStoredSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.accessToken && parsed?.user) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredSession(session) {
  try {
    if (session?.accessToken && session?.user) {
      window.localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ accessToken: session.accessToken, user: session.user })
      );
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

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
  timeout: 35000,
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

function buildOfflineCacheKey(config) {
  const userId = getStoredSession()?.user?.id || 'anon';
  const url = config?.url || '';
  const params = config?.params || {};
  const sortedParams = Object.keys(params)
    .sort()
    .map((key) => `${key}=${String(params[key])}`)
    .join('&');
  return `get:${userId}:${url}${sortedParams ? `?${sortedParams}` : ''}`;
}

function isCacheableGetRequest(config) {
  const method = String(config?.method || 'get').toLowerCase();
  const url = config?.url || '';
  if (method !== 'get') return false;
  if (
    url.includes('/auth/') ||
    url.includes('/health') ||
    url.includes('/intimacy') ||
    url.includes('/menstrual-tracker') ||
    url.includes('/personal-habits')
  ) {
    return false;
  }
  return true;
}

apiClient.interceptors.response.use(
  (response) => {
    if (isCacheableGetRequest(response.config) && response.status === 200) {
      setCachedValue(buildOfflineCacheKey(response.config), response.data).catch(() => {});
    }
    return response.data;
  },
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
          const storedRefreshToken = getStoredRefreshToken();
          refreshPromise = axios
            .post(
              `${APP_CONFIG.apiBaseUrl}/auth/refresh`,
              storedRefreshToken ? { refreshToken: storedRefreshToken } : undefined,
              { withCredentials: true, timeout: 35000 }
            )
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
        const refreshStatus = refreshError.response?.status;
        if (refreshStatus === 401 || refreshStatus === 403) {
          authCallbacks.onAuthFailure();
        }
        return Promise.reject(normalizeApiError(refreshError));
      }
    }

    // Serve cached GET response when offline or API is unreachable
    const isNetworkErr = !error.response || (typeof navigator !== 'undefined' && !navigator.onLine);
    if (isNetworkErr && isCacheableGetRequest(originalRequest)) {
      const cached = await getCachedValue(buildOfflineCacheKey(originalRequest));
      if (cached && typeof cached === 'object') {
        return { ...cached, _fromOfflineCache: true };
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);
