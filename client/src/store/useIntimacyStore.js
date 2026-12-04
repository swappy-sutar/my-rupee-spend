import { create } from 'zustand';
import * as intimacyService from '../services/intimacyService';
import { connectSharedTripSocket, getSharedTripSocket } from '../services/socketClient';
import { useAuthStore } from './useAuthStore';

const PRIVACY_PREFS_KEY = 'myspend_intimacy_privacy_prefs';

function loadPrivacyPrefs() {
  try {
    const raw = localStorage.getItem(PRIVACY_PREFS_KEY);
    if (!raw) {
      return {
        defaultVisibility: 'private',
        hideDetailsInPreviews: true,
        lockSensitiveRecords: true,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      defaultVisibility: 'private',
      hideDetailsInPreviews: parsed.hideDetailsInPreviews ?? true,
      lockSensitiveRecords: parsed.lockSensitiveRecords ?? true,
    };
  } catch {
    return {
      defaultVisibility: 'private',
      hideDetailsInPreviews: true,
      lockSensitiveRecords: true,
    };
  }
}

export const useIntimacyStore = create((set, get) => ({
  records: [],
  meta: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  },
  currentRecord: null,
  calendar: { month: new Date().getMonth() + 1, year: new Date().getFullYear(), days: [] },
  statistics: null,
  privacySettings: { partners: [], auditLogs: [] },
  privacyPrefs: loadPrivacyPrefs(),

  isLoadingRecords: false,
  isLoadingRecord: false,
  isLoadingCalendar: false,
  isLoadingStats: false,
  isLoadingPrivacy: false,
  error: null,

  updatePrivacyPrefs: (partial) => {
    const next = { ...get().privacyPrefs, ...partial, defaultVisibility: 'private' };
    try {
      localStorage.setItem(PRIVACY_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    set({ privacyPrefs: next });
  },

  fetchRecords: async (params = {}) => {
    set({ isLoadingRecords: true, error: null });
    try {
      const res = await intimacyService.listIntimacyRecords(params);
      set({
        records: res.data || [],
        meta: res.meta || get().meta,
        isLoadingRecords: false,
      });
      return res.data || [];
    } catch (err) {
      set({
        isLoadingRecords: false,
        error: err?.message || 'Unable to load records',
      });
      return [];
    }
  },

  fetchRecordById: async (id) => {
    set({ isLoadingRecord: true, error: null });
    try {
      const res = await intimacyService.getIntimacyRecordById(id);
      set({ currentRecord: res.data || null, isLoadingRecord: false });
      return res.data || null;
    } catch (err) {
      set({
        currentRecord: null,
        isLoadingRecord: false,
        error: err?.message || 'Unable to load record',
      });
      return null;
    }
  },

  createRecord: async (payload) => {
    const res = await intimacyService.createIntimacyRecord(payload);
    const created = res.data;
    set((state) => ({
      records: [created, ...state.records],
    }));
    return created;
  },

  updateRecord: async (id, payload) => {
    const res = await intimacyService.updateIntimacyRecord(id, payload);
    const updated = res.data;
    set((state) => ({
      records: state.records.map((r) => (r.id === id ? updated : r)),
      currentRecord: state.currentRecord?.id === id ? updated : state.currentRecord,
    }));
    return updated;
  },

  deleteRecord: async (id) => {
    await intimacyService.deleteIntimacyRecord(id);
    set((state) => ({
      records: state.records.filter((r) => r.id !== id),
      currentRecord: state.currentRecord?.id === id ? null : state.currentRecord,
    }));
  },

  toggleSharing: async (id, payload) => {
    const res = await intimacyService.toggleIntimacySharing(id, payload);
    const updated = res.data;
    set((state) => ({
      records: state.records.map((r) => (r.id === id ? updated : r)),
      currentRecord: state.currentRecord?.id === id ? updated : state.currentRecord,
    }));
    return updated;
  },

  submitPartnerReview: async (id, payload) => {
    const res = await intimacyService.submitIntimacyPartnerReview(id, payload);
    const updated = res.data;
    set((state) => ({
      records: state.records.map((r) => (r.id === id ? updated : r)),
      currentRecord: state.currentRecord?.id === id ? updated : state.currentRecord,
    }));
    return updated;
  },

  fetchCalendar: async ({ month, year }) => {
    set({ isLoadingCalendar: true, error: null });
    try {
      const res = await intimacyService.getIntimacyCalendar({ month, year });
      set({
        calendar: res.data || { month, year, days: [] },
        isLoadingCalendar: false,
      });
      return res.data;
    } catch (err) {
      set({
        isLoadingCalendar: false,
        error: err?.message || 'Unable to load calendar',
      });
      return null;
    }
  },

  fetchStatistics: async (params = {}) => {
    set({ isLoadingStats: true, error: null });
    try {
      const res = await intimacyService.getIntimacyStatistics(params);
      set({ statistics: res.data || null, isLoadingStats: false });
      return res.data;
    } catch (err) {
      set({
        isLoadingStats: false,
        error: err?.message || 'Unable to load statistics',
      });
      return null;
    }
  },

  fetchPrivacySettings: async () => {
    set({ isLoadingPrivacy: true, error: null });
    try {
      const res = await intimacyService.getIntimacyPrivacySettings();
      set({
        privacySettings: res.data || { partners: [], auditLogs: [] },
        isLoadingPrivacy: false,
      });
      return res.data;
    } catch (err) {
      set({
        isLoadingPrivacy: false,
        error: err?.message || 'Unable to load privacy settings',
      });
      return null;
    }
  },

  updateConsent: async (payload) => {
    const res = await intimacyService.updateIntimacyConsent(payload);
    set({ privacySettings: res.data || { partners: [], auditLogs: [] } });
    return res.data;
  },

  purgeSharedRecords: async () => {
    const res = await intimacyService.purgeSharedIntimacyRecords();
    await get().fetchRecords();
    return res.data;
  },

  deleteAllPersonalRecords: async () => {
    const res = await intimacyService.deleteAllPersonalIntimacyRecords();
    set({
      records: [],
      currentRecord: null,
      calendar: { ...get().calendar, days: [] },
      statistics: null,
    });
    return res.data;
  },

  subscribeRealtime: (onRefresh) => {
    const token = useAuthStore.getState().accessToken;
    if (!token) return () => { };
    const socket = getSharedTripSocket() || connectSharedTripSocket(token);
    if (!socket) return () => { };

    const handleSync = () => {
      onRefresh?.();
    };

    const handleRevoked = ({ recordId } = {}) => {
      if (recordId) {
        set((state) => ({
          records: state.records.filter((r) => r.id !== recordId || r.isOwner),
          currentRecord:
            state.currentRecord?.id === recordId && !state.currentRecord?.isOwner
              ? null
              : state.currentRecord,
        }));
      } else {
        set((state) => ({
          records: state.records.filter((r) => r.isOwner),
        }));
      }
      onRefresh?.();
    };

    socket.on('intimacy:record-created', handleSync);
    socket.on('intimacy:record-updated', handleSync);
    socket.on('intimacy:record-deleted', handleSync);
    socket.on('intimacy:sharing-revoked', handleRevoked);

    return () => {
      socket.off('intimacy:record-created', handleSync);
      socket.off('intimacy:record-updated', handleSync);
      socket.off('intimacy:record-deleted', handleSync);
      socket.off('intimacy:sharing-revoked', handleRevoked);
    };
  },
}));
