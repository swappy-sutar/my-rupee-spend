import { create } from 'zustand';
import {
  clearStoredRefreshToken,
  clearStoredSession,
  getStoredRefreshToken,
  getStoredSession,
  registerAuthCallbacks,
  setStoredRefreshToken,
  setStoredSession,
} from '../services/apiClient';
import * as authService from '../services/authService';
import { disconnectSharedTripSocket, updateSocketAuthToken } from '../services/socketClient';

let initPromise = null;
const initialSession = getStoredSession();

export const useAuthStore = create((set, get) => ({
  user: initialSession?.user || null,
  accessToken: initialSession?.accessToken || null,
  isAuthenticated: Boolean(initialSession?.accessToken && initialSession?.user),
  isInitializing: !initialSession && Boolean(getStoredRefreshToken()),

  setSession: ({ accessToken, refreshToken, user }) => {
    if (refreshToken) {
      setStoredRefreshToken(refreshToken);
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
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitializing: false,
    });
  },

  initializeAuth: async () => {
    if (get().isAuthenticated) {
      set({ isInitializing: false });
      return Promise.resolve();
    }

    if (!getStoredRefreshToken()) {
      set({ isInitializing: false });
      return Promise.resolve();
    }

    if (initPromise) return initPromise;
    set({ isInitializing: true });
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
