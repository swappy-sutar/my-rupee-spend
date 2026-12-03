import { create } from 'zustand';
import * as tripService from '../services/tripService';

export const useTripStore = create((set, get) => ({
  trips: [],
  historyStats: null,
  activeTrip: null,
  activities: [],
  tripExpensesData: { totalAmountPaise: 0, expenses: [], breakdown: [] },
  filters: { status: '', search: '', page: 1, limit: 20 },
  isLoading: false,
  isDetailLoading: false,
  error: null,

  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial },
    })),

  fetchTripsAndHistory: async () => {
    const { filters } = get();
    set({ isLoading: true, error: null });
    try {
      const [tripsRes, historyRes] = await Promise.all([
        tripService.listTrips(filters),
        tripService.getTravelHistory(),
      ]);
      set({
        trips: tripsRes.data || [],
        historyStats: historyRes.data || null,
        isLoading: false,
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err?.message || 'Failed to load travel data',
      });
    }
  },

  fetchTripDetail: async (tripId) => {
    set({ isDetailLoading: true, error: null });
    try {
      const [tripRes, activitiesRes, expensesRes] = await Promise.all([
        tripService.getTripById(tripId),
        tripService.listTripActivities(tripId),
        tripService.listTripExpenses(tripId),
      ]);
      set({
        activeTrip: tripRes.data,
        activities: activitiesRes.data || [],
        tripExpensesData: expensesRes.data || { totalAmountPaise: 0, expenses: [], breakdown: [] },
        isDetailLoading: false,
      });
    } catch (err) {
      set({
        isDetailLoading: false,
        error: err?.message || 'Failed to load trip details',
      });
    }
  },

  createTrip: async (payload) => {
    const res = await tripService.createTrip(payload);
    await get().fetchTripsAndHistory();
    return res.data;
  },

  updateTrip: async (tripId, payload) => {
    const res = await tripService.updateTrip(tripId, payload);
    set({ activeTrip: res.data });
    await get().fetchTripsAndHistory();
    return res.data;
  },

  deleteTrip: async (tripId) => {
    await tripService.deleteTrip(tripId);
    set({ activeTrip: null });
    await get().fetchTripsAndHistory();
  },

  addActivity: async (tripId, payload) => {
    await tripService.createTripActivity(tripId, payload);
    await get().fetchTripDetail(tripId);
  },

  updateActivity: async (tripId, activityId, payload) => {
    await tripService.updateTripActivity(tripId, activityId, payload);
    await get().fetchTripDetail(tripId);
  },

  deleteActivity: async (tripId, activityId) => {
    await tripService.deleteTripActivity(tripId, activityId);
    await get().fetchTripDetail(tripId);
  },

  createTripExpense: async (tripId, payload) => {
    await tripService.createTripExpense(tripId, payload);
    await get().fetchTripDetail(tripId);
  },

  linkExpense: async (tripId, expenseId) => {
    await tripService.linkTripExpense(tripId, expenseId);
    await get().fetchTripDetail(tripId);
  },

  unlinkExpense: async (tripId, expenseId) => {
    await tripService.unlinkTripExpense(tripId, expenseId);
    await get().fetchTripDetail(tripId);
  },
}));
