import { create } from 'zustand';
import * as recurringService from '../services/recurringService';
import { showSuccess } from '../utils/toast';

export const useRecurringStore = create((set, get) => ({
  items: [],
  isLoading: false,
  error: null,

  fetchRecurring: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await recurringService.listRecurringExpenses();
      set({ items: res.data || [], isLoading: false });
    } catch (err) {
      set({
        isLoading: false,
        error: err?.message || 'Failed to load recurring expenses',
      });
    }
  },

  createRecurring: async (payload) => {
    await recurringService.createRecurringExpense(payload);
    await get().fetchRecurring();
    showSuccess('Recurring expense created!');
  },

  updateRecurring: async (id, payload) => {
    await recurringService.updateRecurringExpense(id, payload);
    await get().fetchRecurring();
    showSuccess('Recurring expense updated!');
  },

  deleteRecurring: async (id) => {
    await recurringService.deleteRecurringExpense(id);
    await get().fetchRecurring();
    showSuccess('Recurring expense deleted!');
  },

  processDue: async () => {
    const res = await recurringService.processDueRecurring();
    await get().fetchRecurring();
    return res.data;
  },
}));
