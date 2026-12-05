import { create } from 'zustand';
import * as budgetService from '../services/budgetService';
import { showSuccess } from '../utils/toast';

export const useBudgetStore = create((set, get) => ({
  overview: null,
  alerts: [],
  budgets: [],
  isLoading: false,
  error: null,

  fetchBudgets: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await budgetService.listBudgets();
      const data = res.data || {};
      set({
        overview: data.overview || null,
        alerts: data.alerts || [],
        budgets: data.budgets || [],
        isLoading: false,
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err?.message || 'Failed to load budgets',
      });
    }
  },

  createBudget: async (payload) => {
    await budgetService.createBudget(payload);
    await get().fetchBudgets();
    showSuccess('Budget created!');
  },

  updateBudget: async (id, payload) => {
    await budgetService.updateBudget(id, payload);
    await get().fetchBudgets();
    showSuccess('Budget updated!');
  },

  deleteBudget: async (id) => {
    await budgetService.deleteBudget(id);
    await get().fetchBudgets();
    showSuccess('Budget deleted!');
  },
}));
