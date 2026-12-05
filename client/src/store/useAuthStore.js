import { create } from 'zustand';
import {
  clearStoredRefreshToken,
  clearStoredSession,
  getStoredSession,
  hasStoredSessionMarker,
  registerAuthCallbacks,
  setStoredRefreshToken,
  setStoredSession,
} from '../services/apiClient';
import * as authService from '../services/authService';
import { disconnectSharedTripSocket, updateSocketAuthToken } from '../services/socketClient';
import { useOfflineSyncStore } from './useOfflineSyncStore';

let initPromise = null;
const initialSession = getStoredSession();

function isTokenExpiringSoon(token, bufferMs = 5 * 60 * 1000) {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload?.exp) return false;
    return payload.exp * 1000 - Date.now() <= bufferMs;
  } catch {
    return true;
  }
}

export const useAuthStore = create((set, get) => ({
  user: initialSession?.user || null,
  accessToken: initialSession?.accessToken || null,
  isAuthenticated: Boolean(initialSession?.accessToken && initialSession?.user),
  isInitializing: !initialSession && hasStoredSessionMarker(),

  setSession: ({ accessToken, refreshToken, user }) => {
    if (refreshToken) {
      setStoredRefreshToken(refreshToken);
    } else if (accessToken && user) {
      setStoredRefreshToken(true);
    }
    if (accessToken && user) {
      setStoredSession({ accessToken, user });
      updateSocketAuthToken(accessToken);
    }
    set({
      accessToken,
      user,
      isAuthenticated: Boolean(accessToken && user),
      isInitializing: false,
    });
  },

  setUser: (user) => {
    const accessToken = get().accessToken;
    if (accessToken && user) {
      setStoredSession({ accessToken, user });
      updateSocketAuthToken(accessToken);
    }
    set({ user });
  },

  clearAuth: () => {
    clearStoredRefreshToken();
    clearStoredSession();
    disconnectSharedTripSocket();
    useOfflineSyncStore.getState().clearOfflineData().catch(() => {});
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitializing: false,
    });
  },

  initializeAuth: async () => {
    const { isAuthenticated, accessToken } = get();
    const hasRefresh = Boolean(getStoredSession()?.user || hasStoredSessionMarker());

    if (isAuthenticated && !isTokenExpiringSoon(accessToken)) {
      set({ isInitializing: false });
      return Promise.resolve();
    }

    if (!hasRefresh) {
      set({ isInitializing: false });
      return Promise.resolve();
    }

    if (initPromise) return initPromise;
    if (!isAuthenticated) {
      set({ isInitializing: true });
    }
    initPromise = authService
      .refreshSession()
      .then((response) => {
        get().setSession(response.data);
      })
      .catch((err) => {
        if (err?.code === 'UNAUTHORIZED' || err?.code === 'TOKEN_EXPIRED') {
          get().clearAuth();
        } else {
          set({ isInitializing: false });
        }
      })
      .finally(() => {
        initPromise = null;
      });
    return initPromise;
  },

  loginUser: async (credentials) => {
    const response = await authService.login(credentials);
    get().setSession(response.data);
    return response.data;
  },

  registerUser: async (payload) => {
    const response = await authService.register(payload);
    get().setSession(response.data);
    return response.data;
  },

  logoutUser: async () => {
    try {
      await authService.logout();
    } finally {
      get().clearAuth();
    }
  },

  logoutAllUsers: async () => {
    try {
      await authService.logoutAll();
    } finally {
      get().clearAuth();
    }
  },

  updateProfile: async (payload) => {
    const response = await authService.updateCurrentProfile(payload);
    get().setUser(response.data);
    return response.data;
  },

  changePassword: async (payload) => {
    const response = await authService.changeUserPassword(payload);
    get().setSession(response.data);
    return response.data;
  },
}));

registerAuthCallbacks({
  getAccessToken: () => useAuthStore.getState().accessToken,
  onRefreshSuccess: (sessionData) => useAuthStore.getState().setSession(sessionData),
  onAuthFailure: () => useAuthStore.getState().clearAuth(),
});
