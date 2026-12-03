import { create } from 'zustand';
import * as analyticsService from '../services/analyticsService';
import * as budgetService from '../services/budgetService';
import * as incomeService from '../services/incomeService';

export const useDashboardStore = create((set, get) => ({
  period: 'this_month',
  startDate: '',
  endDate: '',
  dashboard: null,
  isLoading: false,
  error: null,

  setPeriod: (period) =>
    set((state) => ({
      period,
      startDate: period === 'custom' ? state.startDate : '',
      endDate: period === 'custom' ? state.endDate : '',
    })),

  setCustomRange: (startDate, endDate) =>
    set({
      period: 'custom',
      startDate,
      endDate,
    }),

  fetchDashboard: async () => {
    const { period, startDate, endDate } = get();
    if (period === 'custom' && (!startDate || !endDate)) {
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const params =
        period === 'custom' ? { period, startDate, endDate } : { period };
      const response = await analyticsService.getDashboardAnalytics(params);
      set({ dashboard: response.data, isLoading: false });
    } catch (err) {
      set({
        isLoading: false,
        error: err?.message || 'Failed to load dashboard analytics',
      });
    }
  },

  addIncome: async (payload) => {
    await incomeService.createIncome(payload);
    await get().fetchDashboard();
  },

  saveMonthlyBudget: async (payload) => {
    await budgetService.upsertMonthlyBudget(payload);
    await get().fetchDashboard();
  },
}));
