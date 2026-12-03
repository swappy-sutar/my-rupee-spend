import { create } from 'zustand';
import * as categoryService from '../services/categoryService';
import * as expenseService from '../services/expenseService';

const DEFAULT_FILTERS = {
  page: 1,
  limit: 10,
  search: '',
  categoryId: '',
  paymentMethod: '',
  startDate: '',
  endDate: '',
  sortBy: 'expenseDate',
  sortOrder: 'desc',
};

export const useExpenseStore = create((set, get) => ({
  expenses: [],
  categories: [],
  meta: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
    filteredTotalPaise: 0,
  },
  filters: { ...DEFAULT_FILTERS },
  isLoadingExpenses: false,
  isLoadingCategories: false,
  error: null,

  setFilters: (partialFilters) =>
    set((state) => ({
      filters: {
        ...state.filters,
        ...partialFilters,
        page: partialFilters.page !== undefined ? partialFilters.page : 1,
      },
    })),

  resetFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),

  fetchCategories: async () => {
    set({ isLoadingCategories: true });
    try {
      const response = await categoryService.listCategories({ type: 'expense' });
      set({ categories: response.data || [], isLoadingCategories: false });
      return response.data || [];
    } catch (err) {
      set({ isLoadingCategories: false, error: err?.message || 'Failed to load categories' });
      return [];
    }
  },

  addCategory: async (payload) => {
    const response = await categoryService.createCategory({ ...payload, type: 'expense' });
    const created = response.data;
    set((state) => ({
      categories: [...state.categories, created],
    }));
    return created;
  },

  fetchExpenses: async () => {
    const { filters } = get();
    set({ isLoadingExpenses: true, error: null });
    try {
      const response = await expenseService.listExpenses(filters);
      set({
        expenses: response.data || [],
        meta: response.meta || get().meta,
        isLoadingExpenses: false,
      });
    } catch (err) {
      set({
        isLoadingExpenses: false,
        error: err?.message || 'Failed to fetch expenses',
      });
    }
  },

  createExpense: async (payload) => {
    const response = await expenseService.createExpense(payload);
    await get().fetchExpenses();
    return response.data;
  },

  updateExpense: async (id, payload) => {
    const response = await expenseService.updateExpense(id, payload);
    await get().fetchExpenses();
    return response.data;
  },

  deleteExpense: async (id) => {
    await expenseService.deleteExpense(id);
    const { expenses, filters } = get();
    if (expenses.length === 1 && filters.page > 1) {
      set((state) => ({
        filters: { ...state.filters, page: state.filters.page - 1 },
      }));
    }
    await get().fetchExpenses();
  },
}));
