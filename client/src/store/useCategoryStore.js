import { create } from 'zustand';
import * as categoryService from '../services/categoryService';
import { showSuccess } from '../utils/toast';

export const useCategoryStore = create((set, get) => ({
  categories: [],
  grandTotalPaise: 0,
  totalExpenseCount: 0,
  filters: {
    type: '',
    startDate: '',
    endDate: '',
  },
  isLoading: false,
  error: null,

  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial },
    })),

  resetFilters: () =>
    set({
      filters: { type: '', startDate: '', endDate: '' },
    }),

  fetchCategorySpending: async () => {
    const { filters } = get();
    set({ isLoading: true, error: null });
    try {
      const response = await categoryService.getCategorySpending(filters);
      const data = response.data || {};
      set({
        categories: data.categories || [],
        grandTotalPaise: data.grandTotalPaise || 0,
        totalExpenseCount: data.totalExpenseCount || 0,
        isLoading: false,
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err?.message || 'Failed to load categories',
      });
    }
  },

  createCategory: async (payload) => {
    const response = await categoryService.createCategory(payload);
    await get().fetchCategorySpending();
    showSuccess('Category created!');
    return response.data;
  },

  updateCategory: async (id, payload) => {
    const response = await categoryService.updateCategory(id, payload);
    await get().fetchCategorySpending();
    showSuccess('Category updated!');
    return response.data;
  },

  deleteCategory: async (id, reassignToCategoryId = null) => {
    const response = await categoryService.deleteCategory(id, reassignToCategoryId);
    await get().fetchCategorySpending();
    showSuccess('Category deleted!');
    return response.data;
  },
}));
