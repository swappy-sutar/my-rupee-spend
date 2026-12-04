import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppLockScreen } from './components/security/AppLockScreen';
import { AppRoutes } from './routes/AppRoutes';
import { useAppLockStore } from './store/useAppLockStore';
import { useAuthStore } from './store/useAuthStore';
import { useIntimacyLockStore } from './store/useIntimacyLockStore';

export default function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);
  const { isLocked, syncForUser, markBackgrounded, checkForegroundLock } = useAppLockStore();
  const syncIntimacyLock = useIntimacyLockStore((s) => s.syncForUser);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    syncForUser(isAuthenticated ? userId : null);
    syncIntimacyLock(isAuthenticated ? userId : null);
  }, [isAuthenticated, userId, syncForUser, syncIntimacyLock]);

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
      {isAuthenticated && isLocked && <AppLockScreen />}
    </BrowserRouter>
  );
}
