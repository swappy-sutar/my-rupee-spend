import { create } from 'zustand';
import {
  clearStoredRefreshToken,
  registerAuthCallbacks,
  setStoredRefreshToken,
} from '../services/apiClient';
import * as authService from '../services/authService';

let initPromise = null;

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitializing: true,

  setSession: ({ accessToken, refreshToken, user }) => {
    if (refreshToken) {
      setStoredRefreshToken(refreshToken);
    }
    set({
      accessToken,
      user,
      isAuthenticated: Boolean(accessToken && user),
      isInitializing: false,
    });
  },

  setUser: (user) => set({ user }),

  clearAuth: () => {
    clearStoredRefreshToken();
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitializing: false,
    });
  },

  initializeAuth: async () => {
    if (initPromise) return initPromise;
    set({ isInitializing: true });
    initPromise = authService
      .refreshSession()
      .then((response) => {
        get().setSession(response.data);
      })
      .catch(() => {
        get().clearAuth();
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
    set({ user: response.data });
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
