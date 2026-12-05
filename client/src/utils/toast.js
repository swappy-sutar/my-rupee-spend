import { useToastStore } from '../store/useToastStore';

export function showSuccess(message, options = {}) {
  return useToastStore.getState().addToast({ type: 'success', message, ...options });
}

export function showError(message, options = {}) {
  return useToastStore.getState().addToast({ type: 'error', message, ...options });
}

export function showWarning(message, options = {}) {
  return useToastStore.getState().addToast({ type: 'warning', message, ...options });
}

export function showInfo(message, options = {}) {
  return useToastStore.getState().addToast({ type: 'info', message, ...options });
}

export function getSafeToastError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  const code = err?.code;
  if (code === 'NETWORK_ERROR') {
    return 'Network error. Please check your connection and try again.';
  }
  if (code === 'UNAUTHORIZED' || code === 'TOKEN_EXPIRED') {
    return 'Your session expired. Please sign in again.';
  }
  const msg = typeof err?.message === 'string' ? err.message.trim() : '';
  if (!msg || /mongoose|mongodb|cast to objectid|econnrefused|syntaxerror|typeerror/i.test(msg)) {
    return fallback;
  }
  return msg;
}
