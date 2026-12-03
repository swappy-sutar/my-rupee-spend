import { create } from 'zustand';

export const useAppStore = create((set) => ({
  apiStatus: 'idle',
  healthData: null,
  error: null,
  setHealthLoading: () => set({ apiStatus: 'loading', error: null }),
  setHealthSuccess: (healthData) => set({ apiStatus: 'connected', healthData, error: null }),
  setHealthError: (error) => set({ apiStatus: 'error', error }),
}));
