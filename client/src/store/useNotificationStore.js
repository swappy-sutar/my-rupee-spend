import { create } from 'zustand';
import * as menstrualService from '../modules/menstrual-tracker/services/menstrualService';
import { listBudgets } from '../services/budgetService';
import { partnerMoneyService } from '../services/partnerMoneyService';
import { connectSharedTripSocket } from '../services/socketClient';
import { formatPaiseToINR } from '../utils/formatCurrency';
import { showSystemNotification } from '../utils/systemNotifications';
import { useToastStore } from './useToastStore';

const READ_REMINDERS_PREFIX = 'myspend_read_reminders_v1_';

function loadReadReminderIds(userId) {
  if (!userId) return new Set();
  try {
    const raw = window.localStorage.getItem(`${READ_REMINDERS_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveReadReminderIds(userId, idSet) {
  if (!userId) return;
  try {
    window.localStorage.setItem(
      `${READ_REMINDERS_PREFIX}${userId}`,
      JSON.stringify(Array.from(idSet).slice(-100))
    );
  } catch {
    // Ignore storage errors
  }
}

function buildSmartReminders({ outstanding, menstrualDash, budgets }, readIds) {
  const reminders = [];
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  // 1. Partner Money repayment reminders
  const openTransfers = outstanding?.openTransfers || [];
  for (const t of openTransfers.slice(0, 10)) {
    if (!t.expectedRepaymentDate || t.outstandingPaise <= 0) continue;
    const dueMs = new Date(t.expectedRepaymentDate).getTime();
    if (Number.isNaN(dueMs)) continue;
    const diffDays = Math.ceil((dueMs - todayStart) / (24 * 60 * 60 * 1000));
    if (diffDays <= 3) {
      const id = `rem-pm-${t.id}-${diffDays <= 0 ? 'due' : 'soon'}`;
      const isDirectionReceived = t.direction === 'RECEIVED';
      reminders.push({
        id,
        category: 'reminder',
        type: 'REMINDER_REPAYMENT',
        title: diffDays < 0 ? 'Repayment Overdue' : diffDays === 0 ? 'Repayment Due Today' : 'Upcoming Repayment',
        message: isDirectionReceived
          ? `You owe ${t.partner?.name || 'partner'} ${formatPaiseToINR(t.outstandingPaise)} for "${t.purpose}".`
          : `${t.partner?.name || 'Partner'} owes ${formatPaiseToINR(t.outstandingPaise)} for "${t.purpose}".`,
        route: '/partner-money',
        createdAt: t.expectedRepaymentDate,
        isRead: readIds.has(id),
      });
    }
  }

  // 2. Menstrual Cycle reminder
  const summary = menstrualDash?.summary;
  if (summary?.predictedNextStartDate && summary?.confidence !== 'insufficient_data') {
    const nextMs = new Date(`${summary.predictedNextStartDate}T00:00:00Z`).getTime();
    const daysLeft = Math.round((nextMs - todayStart) / (24 * 60 * 60 * 1000));
    if (daysLeft >= -2 && daysLeft <= 3) {
      const id = `rem-mc-${summary.predictedNextStartDate}`;
      reminders.push({
        id,
        category: 'reminder',
        type: 'REMINDER_CYCLE',
        title: 'Cycle Reminder',
        message:
          daysLeft < 0
            ? 'Your predicted period window has started. Log your period when ready.'
            : daysLeft === 0
            ? 'Your predicted period is expected today.'
            : `Your predicted period is expected in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`,
        route: '/menstrual-tracker',
        createdAt: new Date().toISOString(),
        isRead: readIds.has(id),
      });
    }
  }

  // 3. Budget alerts (>= 80% used)
  const budgetItems = Array.isArray(budgets) ? budgets : budgets?.budgets || [];
  for (const b of budgetItems) {
    const limit = Number(b.limitPaise || b.amountPaise || 0);
    const spent = Number(b.spentPaise || 0);
    if (limit <= 0) continue;
    const pct = Math.round((spent / limit) * 100);
    if (pct >= 80) {
      const id = `rem-budget-${b.id || b._id}-${pct >= 100 ? 'over' : 'warn'}`;
      const label = b.category?.name || b.name || 'Monthly Budget';
      reminders.push({
        id,
        category: 'reminder',
        type: 'REMINDER_BUDGET',
        title: pct >= 100 ? 'Budget Exceeded' : 'Budget Alert',
        message: `${label} is at ${pct}% (${formatPaiseToINR(spent)} of ${formatPaiseToINR(limit)}).`,
        route: '/budgets',
        createdAt: new Date().toISOString(),
        isRead: readIds.has(id),
      });
    }
  }

  return reminders;
}

let activeUnsub = null;
const seenSocketEventIds = new Set();

export const useNotificationStore = create((set, get) => ({
  userId: null,
  notifications: [],
  reminders: [],
  isLoading: false,

  getAllItems: () => {
    const { notifications, reminders } = get();
    const mappedNotifs = notifications.map((n) => ({
      ...n,
      category: 'activity',
      route:
        n.type === 'INTIMACY_SHARED'
          ? '/intimacy'
          : n.type === 'HABIT_SHARED'
          ? '/personal-habits'
          : n.type === 'MENSTRUAL_SHARED'
          ? '/menstrual-tracker'
          : '/partner-money',
    }));
    return [...mappedNotifs, ...reminders].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  },

  fetchAll: async (userId) => {
    const targetUserId = userId || get().userId;
    if (!targetUserId) return;
    set({ isLoading: true, userId: targetUserId });
    const readReminderIds = loadReadReminderIds(targetUserId);

    const [notifRes, outRes, mcRes, budgetRes] = await Promise.allSettled([
      partnerMoneyService.listNotifications({ limit: 30 }),
      partnerMoneyService.getOutstanding(),
      menstrualService.getMenstrualDashboard(),
      listBudgets(),
    ]);

    const notifications =
      notifRes.status === 'fulfilled'
        ? notifRes.value?.items || notifRes.value?.notifications || []
        : get().notifications;
    const outstanding = outRes.status === 'fulfilled' ? outRes.value : null;
    const menstrualDash = mcRes.status === 'fulfilled' ? mcRes.value?.data || mcRes.value : null;
    const budgets = budgetRes.status === 'fulfilled' ? budgetRes.value?.data || budgetRes.value : [];

    const reminders = buildSmartReminders(
      { outstanding, menstrualDash, budgets },
      readReminderIds
    );

    set({ notifications, reminders, isLoading: false });
  },

  initRealtime: (accessToken, userId) => {
    if (!accessToken || !userId) {
      get().cleanup();
      return;
    }

    if (get().userId !== userId) {
      get().fetchAll(userId);
    }

    if (activeUnsub) {
      activeUnsub();
      activeUnsub = null;
    }

    const socket = connectSharedTripSocket(accessToken);
    if (!socket) return;

    const handleNotification = (payload) => {
      const notif = payload?.data?.notification;
      if (!notif?.id) return;
      if (seenSocketEventIds.has(notif.id)) return;
      seenSocketEventIds.add(notif.id);

      set((state) => {
        const exists = state.notifications.some((n) => n.id === notif.id);
        if (exists) return state;
        return { notifications: [notif, ...state.notifications] };
      });

      useToastStore.getState().addToast({
        type: 'info',
        message: `${notif.title}: ${notif.message}`,
      });

      const targetRoute =
        notif.type === 'INTIMACY_SHARED'
          ? '/intimacy'
          : notif.type === 'HABIT_SHARED'
          ? '/personal-habits'
          : notif.type === 'MENSTRUAL_SHARED'
          ? '/menstrual-tracker'
          : '/partner-money';

      showSystemNotification({
        title: notif.title || 'my₹spend',
        body: notif.message || 'New partner update',
        tag: `notif-${notif.id}`,
        url: targetRoute,
      });
    };

    socket.on('partner-money:notification', handleNotification);
    activeUnsub = () => {
      socket.off('partner-money:notification', handleNotification);
    };
  },

  cleanup: () => {
    if (activeUnsub) {
      activeUnsub();
      activeUnsub = null;
    }
    set({ userId: null, notifications: [], reminders: [], isLoading: false });
  },

  markItemRead: async (item) => {
    if (!item || item.isRead) return;
    const { userId } = get();

    if (item.category === 'reminder') {
      const readIds = loadReadReminderIds(userId);
      readIds.add(item.id);
      saveReadReminderIds(userId, readIds);
      set((state) => ({
        reminders: state.reminders.map((r) => (r.id === item.id ? { ...r, isRead: true } : r)),
      }));
      return;
    }

    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === item.id ? { ...n, isRead: true } : n
      ),
    }));
    try {
      await partnerMoneyService.markNotificationRead(item.id);
    } catch {
      // Ignore transient network errors
    }
  },

  markAllRead: async () => {
    const { userId, reminders } = get();
    const readIds = loadReadReminderIds(userId);
    reminders.forEach((r) => readIds.add(r.id));
    saveReadReminderIds(userId, readIds);

    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      reminders: state.reminders.map((r) => ({ ...r, isRead: true })),
    }));

    try {
      await partnerMoneyService.markAllNotificationsRead();
    } catch {
      // Ignore transient network errors
    }
  },
}));
