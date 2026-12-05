import { create } from 'zustand';
import * as personalHabitService from '../services/personalHabitService';
import { getSafeToastError, showError, showSuccess } from '../utils/toast';

export const usePersonalHabitStore = create((set, get) => ({
  records: [],
  partner: null,
  meta: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  },
  filters: {
    page: 1,
    limit: 20,
    scope: 'all',
    mood: '',
    timeOfDay: '',
    search: '',
  },
  statistics: null,
  isLoadingRecords: false,
  isLoadingStats: false,
  isSaving: false,

  setFilters: (partial) =>
    set((state) => ({
      filters: {
        ...state.filters,
        ...partial,
        page: partial.page !== undefined ? partial.page : 1,
      },
    })),

  resetFilters: () =>
    set({
      filters: {
        page: 1,
        limit: 20,
        scope: 'all',
        mood: '',
        timeOfDay: '',
        search: '',
      },
    }),

  fetchRecords: async (overrideParams) => {
    set({ isLoadingRecords: true });
    try {
      const params = overrideParams || get().filters;
      const res = await personalHabitService.listHabitRecords(params);
      set({
        records: res.data || [],
        partner: res.meta?.partner || null,
        meta: res.meta || get().meta,
        isLoadingRecords: false,
      });
      return res.data || [];
    } catch (err) {
      set({ isLoadingRecords: false });
      showError(getSafeToastError(err, 'Unable to load habit records'));
      return [];
    }
  },

  fetchStatistics: async (params = { period: 'this_month', scope: 'all' }) => {
    set({ isLoadingStats: true });
    try {
      const res = await personalHabitService.getHabitStatistics(params);
      set({
        statistics: res.data || null,
        partner: res.data?.partner || get().partner,
        isLoadingStats: false,
      });
      return res.data || null;
    } catch (err) {
      set({ isLoadingStats: false });
      showError(getSafeToastError(err, 'Unable to load habit statistics'));
      return null;
    }
  },

  createRecord: async (payload) => {
    set({ isSaving: true });
    try {
      const res = await personalHabitService.createHabitRecord(payload);
      set({ isSaving: false });
      showSuccess('Record saved successfully.');
      await get().fetchRecords();
      return res.data;
    } catch (err) {
      set({ isSaving: false });
      showError(getSafeToastError(err, 'Unable to save record'));
      throw err;
    }
  },

  updateRecord: async (id, payload) => {
    set({ isSaving: true });
    try {
      const res = await personalHabitService.updateHabitRecord(id, payload);
      set({ isSaving: false });
      showSuccess('Record updated successfully.');
      await get().fetchRecords();
      return res.data;
    } catch (err) {
      set({ isSaving: false });
      showError(getSafeToastError(err, 'Unable to update record'));
      throw err;
    }
  },

  deleteRecord: async (id) => {
    try {
      await personalHabitService.deleteHabitRecord(id);
      showSuccess('Record deleted successfully.');
      await get().fetchRecords();
    } catch (err) {
      showError(getSafeToastError(err, 'Unable to delete record'));
      throw err;
    }
  },
}));
