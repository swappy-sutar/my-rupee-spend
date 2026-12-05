import { create } from 'zustand';
import * as analyticsService from '../services/analyticsService';
import * as budgetService from '../services/budgetService';
import * as incomeService from '../services/incomeService';
import { showInfo } from '../utils/toast';
import { useOfflineSyncStore } from './useOfflineSyncStore';

function isOfflineOrNetworkError(err) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return err?.code === 'NETWORK_ERROR';
}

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
    try {
      await incomeService.createIncome(payload);
      await get().fetchDashboard();
    } catch (err) {
      if (!isOfflineOrNetworkError(err)) throw err;
      await useOfflineSyncStore.getState().enqueueMutation({
        method: 'POST',
        url: '/incomes',
        payload,
        label: payload?.title || 'Add income',
        entityType: 'income',
      });
      const addedPaise = Number(payload?.amountPaise) || 0;
      if (addedPaise > 0) {
        set((state) => {
          if (!state.dashboard?.metrics) return state;
          const m = state.dashboard.metrics;
          return {
            dashboard: {
              ...state.dashboard,
              metrics: {
                ...m,
                totalIncomePaise: (m.totalIncomePaise || 0) + addedPaise,
                netSavingsPaise: (m.netSavingsPaise || 0) + addedPaise,
              },
            },
          };
        });
      }
      showInfo('Income saved offline. Will sync when online.');
    }
  },

  saveMonthlyBudget: async (payload) => {
    try {
      await budgetService.upsertMonthlyBudget(payload);
      await get().fetchDashboard();
    } catch (err) {
      if (!isOfflineOrNetworkError(err)) throw err;
      await useOfflineSyncStore.getState().enqueueMutation({
        method: 'PUT',
        url: '/budgets/monthly',
        payload,
        label: 'Save monthly budget',
        entityType: 'budget',
      });
      const limitPaise = Number(payload?.limitPaise) || 0;
      if (limitPaise > 0) {
        set((state) => {
          if (!state.dashboard?.metrics) return state;
          const m = state.dashboard.metrics;
          const currentSpend = state.dashboard?.comparison?.currentMonthExpensePaise || 0;
          return {
            dashboard: {
              ...state.dashboard,
              metrics: {
                ...m,
                monthlyBudgetPaise: limitPaise,
                remainingBudgetPaise: limitPaise - currentSpend,
              },
            },
          };
        });
      }
      showInfo('Budget saved offline. Will sync when online.');
    }
  },
}));
