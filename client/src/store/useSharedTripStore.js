import { create } from 'zustand';
import * as sharedTripService from '../services/sharedTripService';

export const useSharedTripStore = create((set, get) => ({
  activeTrips: [],
  pendingInvitations: [],
  dashboard: null,
  isLoading: false,
  isDetailLoading: false,
  error: null,

  fetchSharedTrips: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await sharedTripService.listSharedTrips();
      set({
        activeTrips: res.data?.activeTrips || [],
        pendingInvitations: res.data?.pendingInvitations || [],
        isLoading: false,
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err?.message || 'Failed to load shared trips',
      });
    }
  },

  fetchDashboard: async (tripId) => {
    set({ isDetailLoading: true, error: null });
    try {
      const res = await sharedTripService.getSharedTripDashboard(tripId);
      set({ dashboard: res.data, isDetailLoading: false });
    } catch (err) {
      set({
        isDetailLoading: false,
        error: err?.message || 'Failed to load shared trip details',
      });
    }
  },

  createSharedTrip: async (payload) => {
    const res = await sharedTripService.createSharedTrip(payload);
    await get().fetchSharedTrips();
    return res.data;
  },

  respondInvitation: async (tripId, action) => {
    await sharedTripService.respondToInvitation(tripId, action);
    await get().fetchSharedTrips();
  },

  joinByToken: async (token) => {
    const res = await sharedTripService.joinByInviteToken(token);
    await get().fetchSharedTrips();
    return res.data;
  },

  invitePartner: async (tripId, payload) => {
    const res = await sharedTripService.invitePartner(tripId, payload);
    await get().fetchDashboard(tripId);
    return res.data;
  },

  addSharedExpense: async (tripId, payload) => {
    await sharedTripService.createSharedExpense(tripId, payload);
    await get().fetchDashboard(tripId);
  },

  editSharedExpense: async (tripId, expenseId, payload) => {
    await sharedTripService.updateSharedExpense(tripId, expenseId, payload);
    await get().fetchDashboard(tripId);
  },

  removeSharedExpense: async (tripId, expenseId) => {
    await sharedTripService.deleteSharedExpense(tripId, expenseId);
    await get().fetchDashboard(tripId);
  },

  settleBalance: async (tripId, payload) => {
    await sharedTripService.recordSettlement(tripId, payload);
    await get().fetchDashboard(tripId);
  },
}));
