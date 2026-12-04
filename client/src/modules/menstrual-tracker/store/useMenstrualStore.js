import { create } from 'zustand';
import * as menstrualService from '../services/menstrualService';

export const useMenstrualStore = create((set, get) => ({
  dashboard: null,
  calendar: null,
  insights: null,
  periods: [],
  periodsMeta: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  },
  symptoms: [],
  symptomsMeta: {
    page: 1,
    limit: 31,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  },
  isLoadingDashboard: false,
  isLoadingCalendar: false,
  isLoadingInsights: false,
  isLoadingPeriods: false,
  isLoadingSymptoms: false,
  error: null,

  fetchDashboard: async () => {
    set({ isLoadingDashboard: true, error: null });
    try {
      const res = await menstrualService.getMenstrualDashboard();
      set({ dashboard: res.data || null, isLoadingDashboard: false });
      return res.data || null;
    } catch (err) {
      set({
        isLoadingDashboard: false,
        error: err?.message || 'Unable to load cycle dashboard',
      });
      return null;
    }
  },

  fetchCalendar: async ({ month, year }) => {
    set({ isLoadingCalendar: true, error: null });
    try {
      const res = await menstrualService.getMenstrualCalendar({ month, year });
      set({ calendar: res.data || null, isLoadingCalendar: false });
      return res.data || null;
    } catch (err) {
      set({
        isLoadingCalendar: false,
        error: err?.message || 'Unable to load cycle calendar',
      });
      return null;
    }
  },

  fetchInsights: async () => {
    set({ isLoadingInsights: true, error: null });
    try {
      const res = await menstrualService.getMenstrualInsights();
      set({ insights: res.data || null, isLoadingInsights: false });
      return res.data || null;
    } catch (err) {
      set({
        isLoadingInsights: false,
        error: err?.message || 'Unable to load cycle insights',
      });
      return null;
    }
  },

  fetchPeriods: async (params = {}) => {
    set({ isLoadingPeriods: true, error: null });
    try {
      const res = await menstrualService.listPeriods(params);
      set({
        periods: res.data || [],
        periodsMeta: res.meta || get().periodsMeta,
        isLoadingPeriods: false,
      });
      return res.data || [];
    } catch (err) {
      set({
        isLoadingPeriods: false,
        error: err?.message || 'Unable to load period history',
      });
      return [];
    }
  },

  createPeriod: async (payload) => {
    const res = await menstrualService.createPeriod(payload);
    return res.data;
  },

  updatePeriod: async (id, payload) => {
    const res = await menstrualService.updatePeriod(id, payload);
    return res.data;
  },

  deletePeriod: async (id) => {
    await menstrualService.deletePeriod(id);
    set((state) => ({
      periods: state.periods.filter((p) => p.id !== id),
    }));
  },

  fetchSymptoms: async (params = {}) => {
    set({ isLoadingSymptoms: true, error: null });
    try {
      const res = await menstrualService.listSymptoms(params);
      set({
        symptoms: res.data || [],
        symptomsMeta: res.meta || get().symptomsMeta,
        isLoadingSymptoms: false,
      });
      return res.data || [];
    } catch (err) {
      set({
        isLoadingSymptoms: false,
        error: err?.message || 'Unable to load daily symptoms',
      });
      return [];
    }
  },

  upsertSymptom: async (payload) => {
    const res = await menstrualService.upsertSymptom(payload);
    return res.data;
  },

  updateSymptom: async (id, payload) => {
    const res = await menstrualService.updateSymptom(id, payload);
    return res.data;
  },

  deleteSymptom: async (id) => {
    await menstrualService.deleteSymptom(id);
    set((state) => ({
      symptoms: state.symptoms.filter((s) => s.id !== id),
    }));
  },
}));
