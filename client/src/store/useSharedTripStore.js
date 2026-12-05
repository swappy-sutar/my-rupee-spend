import { create } from 'zustand';
import * as sharedTripService from '../services/sharedTripService';
import { showSuccess } from '../utils/toast';

const seenEventIds = [];
const seenEventSet = new Set();

function markEventSeen(eventId) {
  if (!eventId) return false;
  if (seenEventSet.has(eventId)) return true;
  seenEventSet.add(eventId);
  seenEventIds.push(eventId);
  if (seenEventIds.length > 300) {
    const oldest = seenEventIds.shift();
    if (oldest) seenEventSet.delete(oldest);
  }
  return false;
}

function toPresenceMap(presenceList = []) {
  const map = {};
  for (const item of presenceList) {
    if (item?.userId) {
      map[String(item.userId)] = item;
    }
  }
  return map;
}

export const useSharedTripStore = create((set, get) => ({
  activeTrips: [],
  pendingInvitations: [],
  dashboard: null,
  socketConnected: false,
  presenceByTrip: {},
  isLoading: false,
  isDetailLoading: false,
  error: null,

  setSocketConnected: (socketConnected) => set({ socketConnected }),

  setPresenceForTrip: (tripId, presenceList) =>
    set((state) => ({
      presenceByTrip: {
        ...state.presenceByTrip,
        [String(tripId)]: toPresenceMap(presenceList),
      },
    })),

  applySocketEvent: (eventName, payload) => {
    if (!payload) return;
    if (payload.eventId && markEventSeen(payload.eventId)) {
      return;
    }

    const tid = String(payload.sharedTripId || '');
    const data = payload.data || {};

    if (eventName === 'member:presence-updated' && data.presence) {
      get().setPresenceForTrip(tid, data.presence);
      return;
    }

    if (eventName === 'member:online' || eventName === 'member:offline') {
      const uid = String(data.userId || payload.entityId || '');
      if (uid) {
        set((state) => ({
          presenceByTrip: {
            ...state.presenceByTrip,
            [tid]: {
              ...(state.presenceByTrip[tid] || {}),
              [uid]: {
                userId: uid,
                name: data.name || 'Partner',
                avatarUrl: data.avatarUrl || null,
                online: eventName === 'member:online',
                lastActiveAt: data.lastActiveAt || payload.timestamp,
              },
            },
          },
        }));
      }
      return;
    }

    const currentDashboard = get().dashboard;
    if (!currentDashboard || String(currentDashboard.trip?.id) !== tid) {
      return;
    }

    if (eventName === 'trip:updated' || eventName === 'budget:updated') {
      set({
        dashboard: {
          ...currentDashboard,
          trip: data.trip ? { ...currentDashboard.trip, ...data.trip } : currentDashboard.trip,
        },
      });
      return;
    }

    if (eventName === 'trip:member-joined') {
      set({
        dashboard: {
          ...currentDashboard,
          trip: data.trip ? { ...currentDashboard.trip, ...data.trip } : currentDashboard.trip,
          members: data.members || currentDashboard.members,
        },
      });
      return;
    }

    if (eventName === 'expense:created' && data.expense) {
      const exists = currentDashboard.expenses.some((e) => e.id === data.expense.id);
      set({
        dashboard: {
          ...currentDashboard,
          expenses: exists
            ? currentDashboard.expenses.map((e) => (e.id === data.expense.id ? data.expense : e))
            : [data.expense, ...currentDashboard.expenses],
          summary: data.summary || currentDashboard.summary,
        },
      });
      return;
    }

    if (eventName === 'expense:updated' && data.expense) {
      set({
        dashboard: {
          ...currentDashboard,
          expenses: currentDashboard.expenses.map((e) =>
            e.id === data.expense.id ? data.expense : e
          ),
          summary: data.summary || currentDashboard.summary,
        },
      });
      return;
    }

    if (eventName === 'expense:deleted' && data.expenseId) {
      set({
        dashboard: {
          ...currentDashboard,
          expenses: currentDashboard.expenses.filter((e) => e.id !== data.expenseId),
          summary: data.summary || currentDashboard.summary,
        },
      });
      return;
    }

    if (eventName === 'settlement:created' && data.settlement) {
      const exists = currentDashboard.settlements.some((s) => s.id === data.settlement.id);
      set({
        dashboard: {
          ...currentDashboard,
          settlements: exists
            ? currentDashboard.settlements
            : [data.settlement, ...currentDashboard.settlements],
          summary: data.summary || currentDashboard.summary,
        },
      });
    }
  },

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
      const nextDashboard = res.data;
      set((state) => ({
        dashboard: nextDashboard,
        isDetailLoading: false,
        presenceByTrip: nextDashboard?.presence
          ? {
              ...state.presenceByTrip,
              [String(tripId)]: toPresenceMap(nextDashboard.presence),
            }
          : state.presenceByTrip,
      }));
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
    showSuccess('Shared trip created!');
    return res.data;
  },

  updateSharedTrip: async (tripId, payload) => {
    const res = await sharedTripService.updateSharedTrip(tripId, payload);
    await Promise.all([get().fetchDashboard(tripId), get().fetchSharedTrips()]);
    showSuccess('Shared trip updated!');
    return res.data;
  },

  deleteSharedTrip: async (tripId) => {
    await sharedTripService.deleteSharedTrip(tripId);
    set((state) => ({
      dashboard: state.dashboard?.trip?.id === tripId ? null : state.dashboard,
      activeTrips: state.activeTrips.filter((t) => t.id !== tripId),
    }));
    showSuccess('Shared trip deleted!');
  },

  createInvitationCode: async (tripId, payload) => {
    const res = await sharedTripService.createInvitationCode(tripId, payload);
    return res.data;
  },

  getActiveInvitation: async (tripId) => {
    const res = await sharedTripService.getActiveInvitation(tripId);
    return res.data;
  },

  revokeInvitation: async (tripId, invitationId) => {
    const res = await sharedTripService.revokeInvitation(tripId, invitationId);
    return res.data;
  },

  joinByCode: async (code) => {
    const res = await sharedTripService.joinByCode(code);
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
    showSuccess('Shared expense added!');
  },

  editSharedExpense: async (tripId, expenseId, payload) => {
    await sharedTripService.updateSharedExpense(tripId, expenseId, payload);
    await get().fetchDashboard(tripId);
    showSuccess('Shared expense updated!');
  },

  removeSharedExpense: async (tripId, expenseId) => {
    await sharedTripService.deleteSharedExpense(tripId, expenseId);
    await get().fetchDashboard(tripId);
    showSuccess('Shared expense deleted!');
  },

  settleBalance: async (tripId, payload) => {
    await sharedTripService.recordSettlement(tripId, payload);
    await get().fetchDashboard(tripId);
    showSuccess('Settlement recorded!');
  },
}));
