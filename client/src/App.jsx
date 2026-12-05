import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppLockScreen } from './components/security/AppLockScreen';
import { GenderPromptModal } from './components/security/GenderPromptModal';
import { AppRoutes } from './routes/AppRoutes';
import { useAppLockStore } from './store/useAppLockStore';
import { useAuthStore } from './store/useAuthStore';
import { useDashboardStore } from './store/useDashboardStore';
import { useExpenseStore } from './store/useExpenseStore';
import { useIntimacyLockStore } from './store/useIntimacyLockStore';
import { useNotificationStore } from './store/useNotificationStore';
import { useOfflineSyncStore } from './store/useOfflineSyncStore';

export default function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.user?.id);
  const { isLocked, syncForUser, markBackgrounded, checkForegroundLock } = useAppLockStore();
  const syncIntimacyLock = useIntimacyLockStore((s) => s.syncForUser);
  const initNotifications = useNotificationStore((s) => s.initRealtime);
  const cleanupNotifications = useNotificationStore((s) => s.cleanup);
  const setOnline = useOfflineSyncStore((s) => s.setOnline);
  const refreshOutbox = useOfflineSyncStore((s) => s.refreshOutbox);
  const syncOutbox = useOfflineSyncStore((s) => s.syncOutbox);

  useEffect(() => {
    initializeAuth();
    refreshOutbox();
  }, [initializeAuth, refreshOutbox]);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      if (isAuthenticated) {
        syncOutbox();
      }
    };
    const handleOffline = () => setOnline(false);
    const handleOfflineSynced = () => {
      if (isAuthenticated) {
        useExpenseStore.getState().fetchExpenses();
        useDashboardStore.getState().fetchDashboard();
      }
    };
    const handleSwMessage = (event) => {
      if (event.data?.type === 'TRIGGER_OUTBOX_SYNC' && isAuthenticated) {
        syncOutbox();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('myspend:offline-synced', handleOfflineSynced);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    if (isAuthenticated && navigator.onLine) {
      syncOutbox();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('myspend:offline-synced', handleOfflineSynced);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [isAuthenticated, setOnline, syncOutbox]);

  useEffect(() => {
    syncForUser(isAuthenticated ? userId : null);
    syncIntimacyLock(isAuthenticated ? userId : null);
  }, [isAuthenticated, userId, syncForUser, syncIntimacyLock]);

  useEffect(() => {
    if (isAuthenticated && accessToken && userId) {
      initNotifications(accessToken, userId);
    } else {
      cleanupNotifications();
    }
  }, [isAuthenticated, accessToken, userId, initNotifications, cleanupNotifications]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        markBackgrounded();
      } else if (document.visibilityState === 'visible') {
        checkForegroundLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [markBackgrounded, checkForegroundLock]);

  return (
    <BrowserRouter>
      <AppRoutes />
      <GenderPromptModal />
      {isAuthenticated && isLocked && <AppLockScreen />}
    </BrowserRouter>
  );
}
