import { create } from 'zustand';
import { partnerMoneyService } from '../services/partnerMoneyService';
import { connectSharedTripSocket } from '../services/socketClient';
import { showSuccess } from '../utils/toast';
import { useAuthStore } from './useAuthStore';

const MAX_SEEN_EVENTS = 250;

const DEFAULT_SUMMARY = {
  totalSentPaise: 0,
  totalReceivedPaise: 0,
  totalRepaidToMePaise: 0,
  totalRepaidByMePaise: 0,
  outstandingReceivablePaise: 0,
  outstandingPayablePaise: 0,
  netOutstandingPaise: 0,
  totalGiftsGivenPaise: 0,
  totalGiftsReceivedPaise: 0,
  totalSavingsGivenPaise: 0,
  totalSavingsReceivedPaise: 0,
  totalSupportGivenPaise: 0,
  totalLoansIssuedPaise: 0,
};

export const usePartnerMoneyStore = create((set, get) => ({
  summary: DEFAULT_SUMMARY,
  partners: [],
  transfers: [],
  pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
  outstanding: { byPartner: [], openTransfers: [] },
  notifications: [],
  unreadCount: 0,
  selectedTransfer: null,
  selectedRepayments: [],
  monthlyReport: null,
  yearlyReport: null,
  isLoading: false,
  isDetailLoading: false,
  isReportLoading: false,
  socketConnected: false,
  error: null,
  seenEventIds: [],

  async fetchDashboard(params = {}) {
    set({ isLoading: true, error: null });
    try {
      const data = await partnerMoneyService.getDashboard(params);
      set({
        summary: data.summary || DEFAULT_SUMMARY,
        partners: data.partners || [],
        transfers: data.transfers || [],
        pagination: data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 },
        outstanding: data.outstanding || { byPartner: [], openTransfers: [] },
        notifications: data.notifications?.items || [],
        unreadCount: data.notifications?.unreadCount || 0,
        isLoading: false,
      });
      return data;
    } catch (err) {
      set({ isLoading: false, error: err?.message || 'Failed to load Partner Money dashboard' });
      throw err;
    }
  },

  async fetchTransfers(params = {}) {
    set({ isLoading: true, error: null });
    try {
      const data = await partnerMoneyService.listTransfers(params);
      set({
        transfers: data.items || [],
        pagination: data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 },
        isLoading: false,
      });
      return data;
    } catch (err) {
      set({ isLoading: false, error: err?.message || 'Failed to load transfers' });
      throw err;
    }
  },

  async fetchTransferDetail(id) {
    set({ isDetailLoading: true, error: null });
    try {
      const data = await partnerMoneyService.getTransferDetail(id);
      set({
        selectedTransfer: data.transfer,
        selectedRepayments: data.repayments || [],
        isDetailLoading: false,
      });
      return data;
    } catch (err) {
      set({ isDetailLoading: false, error: err?.message || 'Failed to load transfer details' });
      throw err;
    }
  },

  async fetchMonthlyReport(params = {}) {
    set({ isReportLoading: true, error: null });
    try {
      const report = await partnerMoneyService.getMonthlyReport(params);
      set({ monthlyReport: report, isReportLoading: false });
      return report;
    } catch (err) {
      set({ isReportLoading: false, error: err?.message || 'Failed to load monthly report' });
      throw err;
    }
  },

  async fetchYearlyReport(params = {}) {
    set({ isReportLoading: true, error: null });
    try {
      const report = await partnerMoneyService.getYearlyReport(params);
      set({ yearlyReport: report, isReportLoading: false });
      return report;
    } catch (err) {
      set({ isReportLoading: false, error: err?.message || 'Failed to load yearly report' });
      throw err;
    }
  },

  async connectPartner(email) {
    const result = await partnerMoneyService.connectPartner(email);
    await get().fetchDashboard();
    showSuccess(result?.alreadyConnected ? 'Partner already connected' : 'Partner connected!');
    return result;
  },

  async sendMoney(payload) {
    const transfer = await partnerMoneyService.createTransfer(payload);
    await get().fetchDashboard();
    showSuccess('Transfer recorded!');
    return transfer;
  },

  async recordRepayment(transferId, payload) {
    const result = await partnerMoneyService.recordRepayment(transferId, payload);
    if (get().selectedTransfer?.id === transferId) {
      await get().fetchTransferDetail(transferId);
    }
    await get().fetchDashboard();
    showSuccess('Repayment recorded!');
    return result;
  },

  async cancelTransfer(transferId, reason) {
    const transfer = await partnerMoneyService.cancelTransfer(transferId, reason);
    if (get().selectedTransfer?.id === transferId) {
      set({ selectedTransfer: transfer });
    }
    await get().fetchDashboard();
    showSuccess('Transfer cancelled!');
    return transfer;
  },

  async updateTransfer(transferId, payload) {
    const transfer = await partnerMoneyService.updateTransfer(transferId, payload);
    if (get().selectedTransfer?.id === transferId) {
      await get().fetchTransferDetail(transferId);
    }
    await get().fetchDashboard();
    showSuccess('Transfer updated!');
    return transfer;
  },

  async deleteTransfer(transferId) {
    await partnerMoneyService.deleteTransfer(transferId);
    set((state) => ({
      transfers: state.transfers.filter((t) => t.id !== transferId),
      selectedTransfer: state.selectedTransfer?.id === transferId ? null : state.selectedTransfer,
    }));
    await get().fetchDashboard();
    showSuccess('Transfer deleted!');
  },

  async markNotificationRead(notificationId) {
    await partnerMoneyService.markNotificationRead(notificationId);
    set((state) => {
      const next = state.notifications.map((n) =>
        n.id === notificationId ? { ...n, isRead: true } : n
      );
      return {
        notifications: next,
        unreadCount: next.filter((n) => !n.isRead).length,
      };
    });
  },

  async markAllNotificationsRead() {
    await partnerMoneyService.markAllNotificationsRead();
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
  },

  applySocketEvent(eventName, payload) {
    if (!payload) return;
    const { eventId, data } = payload;

    if (eventId) {
      const seen = get().seenEventIds;
      if (seen.includes(eventId)) return;
      set({ seenEventIds: [...seen.slice(-(MAX_SEEN_EVENTS - 1)), eventId] });
    }

    if (eventName === 'partner-money:balance-updated' && data?.balances) {
      set({ summary: data.balances });
      return;
    }

    if (eventName === 'partner-money:notification' && data?.notification) {
      set((state) => {
        const exists = state.notifications.some((n) => n.id === data.notification.id);
        if (exists) return state;
        return {
          notifications: [data.notification, ...state.notifications].slice(0, 20),
          unreadCount: state.unreadCount + (data.notification.isRead ? 0 : 1),
        };
      });
      return;
    }

    if (
      eventName === 'partner-money:transfer-created' ||
      eventName === 'partner-money:transfer-updated' ||
      eventName === 'partner-money:transfer-cancelled' ||
      eventName === 'partner-money:repayment-created'
    ) {
      const transfer = data?.transfer;
      if (transfer?.deleted && transfer.id) {
        set((state) => ({
          transfers: state.transfers.filter((t) => t.id !== transfer.id),
          selectedTransfer:
            state.selectedTransfer?.id === transfer.id ? null : state.selectedTransfer,
        }));
      } else if (transfer) {
        set((state) => {
          const exists = state.transfers.some((t) => t.id === transfer.id);
          const nextTransfers = exists
            ? state.transfers.map((t) => (t.id === transfer.id ? transfer : t))
            : [transfer, ...state.transfers];

          const isSelected = state.selectedTransfer?.id === transfer.id;
          const nextRepayments =
            isSelected && data?.repayment
              ? [
                  data.repayment,
                  ...state.selectedRepayments.filter((r) => r.id !== data.repayment.id),
                ]
              : state.selectedRepayments;

          return {
            transfers: nextTransfers,
            selectedTransfer: isSelected ? transfer : state.selectedTransfer,
            selectedRepayments: nextRepayments,
          };
        });
      }
      // Refresh authoritative outstanding list on transfer state changes
      partnerMoneyService
        .getOutstanding()
        .then((outstanding) => set({ outstanding }))
        .catch(() => {});
    }
  },

  subscribeRealtime() {
    const token = useAuthStore.getState().accessToken;
    const socket = connectSharedTripSocket(token);
    if (!socket) return () => {};

    const events = [
      'partner-money:transfer-created',
      'partner-money:repayment-created',
      'partner-money:transfer-updated',
      'partner-money:transfer-cancelled',
      'partner-money:balance-updated',
      'partner-money:notification',
    ];

    const handlers = new Map();
    for (const ev of events) {
      const fn = (payload) => get().applySocketEvent(ev, payload);
      handlers.set(ev, fn);
      socket.on(ev, fn);
    }

    const onConnect = () => {
      set({ socketConnected: true });
      get().fetchDashboard().catch(() => {});
    };
    const onDisconnect = () => set({ socketConnected: false });

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    set({ socketConnected: Boolean(socket.connected) });

    return () => {
      for (const [ev, fn] of handlers.entries()) {
        socket.off(ev, fn);
      }
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  },
}));
