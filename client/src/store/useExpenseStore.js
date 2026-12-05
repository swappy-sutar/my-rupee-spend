import { create } from 'zustand';
import * as categoryService from '../services/categoryService';
import * as expenseService from '../services/expenseService';
import { showInfo } from '../utils/toast';
import { useDashboardStore } from './useDashboardStore';
import { useOfflineSyncStore } from './useOfflineSyncStore';

function refreshDashboardIfLoaded() {
  const dashState = useDashboardStore.getState();
  if (dashState.dashboard) {
    dashState.fetchDashboard().catch(() => {});
  }
}

function isOfflineOrNetworkError(err) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return err?.code === 'NETWORK_ERROR';
}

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
    try {
      const response = await expenseService.createExpense(payload);
      await get().fetchExpenses();
      refreshDashboardIfLoaded();
      return response.data;
    } catch (err) {
      if (!isOfflineOrNetworkError(err)) throw err;

      const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await useOfflineSyncStore.getState().enqueueMutation({
        method: 'POST',
        url: '/expenses',
        payload,
        label: payload?.title || 'Add expense',
        entityType: 'expense',
        tempId,
      });

      const matchedCategory =
        get().categories.find((c) => (c.id || c._id) === payload.categoryId) || null;
      const optimisticExpense = {
        _id: tempId,
        id: tempId,
        ...payload,
        category: matchedCategory,
        _offlinePending: true,
        createdAt: new Date().toISOString(),
      };

      set((state) => ({
        expenses: [optimisticExpense, ...state.expenses],
        meta: {
          ...state.meta,
          total: (state.meta.total || 0) + 1,
          filteredTotalPaise: (state.meta.filteredTotalPaise || 0) + (payload.amountPaise || 0),
        },
      }));
      showInfo('Expense saved offline. Will sync when online.');
      return optimisticExpense;
    }
  },

  updateExpense: async (id, payload) => {
    const isTemp = String(id).startsWith('temp_');
    if (isTemp || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      await useOfflineSyncStore.getState().enqueueMutation({
        method: 'PATCH',
        url: `/expenses/${id}`,
        payload,
        label: payload?.title || 'Update expense',
        entityType: 'expense',
        tempId: id,
      });

      const matchedCategory = payload?.categoryId
        ? get().categories.find((c) => (c.id || c._id) === payload.categoryId) || null
        : null;

      set((state) => ({
        expenses: state.expenses.map((exp) =>
          (exp.id || exp._id) === id
            ? {
                ...exp,
                ...payload,
                ...(matchedCategory ? { category: matchedCategory } : {}),
                _offlinePending: true,
              }
            : exp
        ),
      }));
      showInfo('Changes saved offline. Will sync when online.');
      return get().expenses.find((exp) => (exp.id || exp._id) === id) || null;
    }

    try {
      const response = await expenseService.updateExpense(id, payload);
      await get().fetchExpenses();
      refreshDashboardIfLoaded();
      return response.data;
    } catch (err) {
      if (!isOfflineOrNetworkError(err)) throw err;

      await useOfflineSyncStore.getState().enqueueMutation({
        method: 'PATCH',
        url: `/expenses/${id}`,
        payload,
        label: payload?.title || 'Update expense',
        entityType: 'expense',
        tempId: id,
      });

      set((state) => ({
        expenses: state.expenses.map((exp) =>
          (exp.id || exp._id) === id ? { ...exp, ...payload, _offlinePending: true } : exp
        ),
      }));
      showInfo('Changes saved offline. Will sync when online.');
      return get().expenses.find((exp) => (exp.id || exp._id) === id) || null;
    }
  },

  deleteExpense: async (id) => {
    const isTemp = String(id).startsWith('temp_');
    const applyOptimisticDelete = () => {
      set((state) => {
        const target = state.expenses.find((exp) => (exp.id || exp._id) === id);
        return {
          expenses: state.expenses.filter((exp) => (exp.id || exp._id) !== id),
          meta: {
            ...state.meta,
            total: Math.max(0, (state.meta.total || 0) - 1),
            filteredTotalPaise: Math.max(
              0,
              (state.meta.filteredTotalPaise || 0) - (target?.amountPaise || 0)
            ),
          },
        };
      });
    };

    if (isTemp || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      await useOfflineSyncStore.getState().enqueueMutation({
        method: 'DELETE',
        url: `/expenses/${id}`,
        payload: null,
        label: 'Delete expense',
        entityType: 'expense',
        tempId: id,
      });
      applyOptimisticDelete();
      showInfo('Deletion queued offline. Will sync when online.');
      return;
    }

    try {
      await expenseService.deleteExpense(id);
      const { expenses, filters } = get();
      if (expenses.length === 1 && filters.page > 1) {
        set((state) => ({
          filters: { ...state.filters, page: state.filters.page - 1 },
        }));
      }
      await get().fetchExpenses();
      refreshDashboardIfLoaded();
    } catch (err) {
      if (!isOfflineOrNetworkError(err)) throw err;

      await useOfflineSyncStore.getState().enqueueMutation({
        method: 'DELETE',
        url: `/expenses/${id}`,
        payload: null,
        label: 'Delete expense',
        entityType: 'expense',
        tempId: id,
      });
      applyOptimisticDelete();
      showInfo('Deletion queued offline. Will sync when online.');
    }
  },
}));
