import { Cloud, CloudOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo } from '../ui/BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';

export function DashboardHeader() {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const currentMonthYear = new Intl.DateTimeFormat('en-IN', {
    timeZone: userTimezone,
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <header className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center border-b border-sw-border bg-sw-surface/90 backdrop-blur-md lg:left-64">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4">
        <Link to="/" className="lg:hidden">
          <BrandLogo size="md" subtitle={currentMonthYear} />
        </Link>

        <div className="hidden lg:block">
          <p className="text-sm font-semibold text-sw-text">{currentMonthYear}</p>
          <p className="text-[11px] text-sw-muted">INR &bull; {userTimezone}</p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              isOnline
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400'
            }`}
          >
            {isOnline ? <Cloud className="h-3 w-3" /> : <CloudOff className="h-3 w-3" />}
            <span>{isOnline ? 'Synced' : 'Offline'}</span>
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
