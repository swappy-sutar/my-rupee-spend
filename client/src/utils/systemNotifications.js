const PREF_KEY = 'myspend_system_notifications_enabled';

export function isSystemNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getSystemNotificationPermission() {
  if (!isSystemNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export function isSystemNotificationEnabled() {
  if (!isSystemNotificationSupported()) return false;
  if (window.Notification.permission !== 'granted') return false;
  try {
    return localStorage.getItem(PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setSystemNotificationEnabled(enabled) {
  try {
    localStorage.setItem(PREF_KEY, String(Boolean(enabled)));
  } catch {
    // ignore storage errors
  }
}

export async function requestSystemNotificationPermission() {
  if (!isSystemNotificationSupported()) return 'unsupported';
  const permission = await window.Notification.requestPermission();
  if (permission === 'granted') {
    setSystemNotificationEnabled(true);
  }
  return permission;
}

export async function showSystemNotification({ title, body, tag, url = '/' }) {
  if (!isSystemNotificationEnabled()) return false;

  const options = {
    body: body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: tag || `myspend-${Date.now()}`,
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    const n = new window.Notification(title, options);
    n.onclick = () => {
      window.focus();
      if (url && window.location.pathname !== url) {
        window.location.assign(url);
      }
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
