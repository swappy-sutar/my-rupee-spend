import { create } from 'zustand';

const TOAST_DURATIONS_MS = {
  success: 3000,
  info: 3000,
  warning: 5000,
  error: 5000,
};

const activeTimers = new Map();

function clearToastTimer(id) {
  const timer = activeTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    activeTimers.delete(id);
  }
}

export const useToastStore = create((set, get) => ({
  toasts: [],

  addToast: ({ type = 'info', message, dedupeKey = '', duration } = {}) => {
    const cleanMessage = String(message || '').trim();
    if (!cleanMessage) return null;

    const normalizedType = TOAST_DURATIONS_MS[type] ? type : 'info';
    const key = dedupeKey || `${normalizedType}:${cleanMessage}`;

    const alreadyActive = get().toasts.some((t) => t.key === key && !t.isExiting);
    if (alreadyActive) {
      return null;
    }

    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const timeoutMs = Number(duration) > 0 ? Number(duration) : TOAST_DURATIONS_MS[normalizedType];

    set((state) => ({
      toasts: [...state.toasts.slice(-4), { id, key, type: normalizedType, message: cleanMessage, isExiting: false }],
    }));

    const timer = setTimeout(() => {
      get().removeToast(id);
    }, timeoutMs);
    activeTimers.set(id, timer);

    return id;
  },

  removeToast: (id) => {
    clearToastTimer(id);
    set((state) => ({
      toasts: state.toasts.map((t) => (t.id === id ? { ...t, isExiting: true } : t)),
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 180);
  },
}));
