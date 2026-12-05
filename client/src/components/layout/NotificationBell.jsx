import {
  Bell,
  CalendarHeart,
  CheckCheck,
  Flame,
  HandCoins,
  Heart,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotificationStore } from '../../store/useNotificationStore';
import {
  getSystemNotificationPermission,
  requestSystemNotificationPermission,
} from '../../utils/systemNotifications';
import { BottomSheet } from '../ui/BottomSheet';

function getNotificationIcon(type) {
  switch (type) {
    case 'INTIMACY_SHARED':
      return { Icon: Heart, bg: 'bg-pink-500/15', color: 'text-pink-400' };
    case 'HABIT_SHARED':
      return { Icon: Flame, bg: 'bg-fuchsia-500/15', color: 'text-pink-400' };
    case 'MENSTRUAL_SHARED':
    case 'REMINDER_CYCLE':
      return { Icon: CalendarHeart, bg: 'bg-rose-500/15', color: 'text-rose-400' };
    case 'REMINDER_BUDGET':
      return { Icon: Wallet, bg: 'bg-amber-500/15', color: 'text-amber-400' };
    default:
      return { Icon: HandCoins, bg: 'bg-violet-500/15', color: 'text-violet-400' };
  }
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function NotificationBell() {
  const navigate = useNavigate();
  const { notifications, reminders, isLoading, fetchAll, markItemRead, markAllRead } =
    useNotificationStore();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'activity' | 'reminders'
  const [notifPerm, setNotifPerm] = useState(() => getSystemNotificationPermission());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const containerRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isOpen || isMobile) return undefined;
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [isOpen, isMobile]);

  const allItems = useMemo(() => {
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
  }, [notifications, reminders]);

  const unreadCount = useMemo(
    () => allItems.filter((item) => !item.isRead).length,
    [allItems]
  );

  const visibleItems = useMemo(() => {
    if (activeTab === 'activity') return allItems.filter((i) => i.category === 'activity');
    if (activeTab === 'reminders') return allItems.filter((i) => i.category === 'reminder');
    return allItems;
  }, [allItems, activeTab]);

  const handleSelectItem = async (item) => {
    await markItemRead(item);
    setIsOpen(false);
    if (item.route) {
      navigate(item.route);
    }
  };

  const panelContent = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-sw-border bg-sw-bg/60 p-0.5 text-[11px] font-semibold">
          {[
            { key: 'all', label: `All (${allItems.length})` },
            { key: 'activity', label: 'Activity' },
            { key: 'reminders', label: `Reminders (${reminders.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-lg px-2.5 py-1 transition ${
                activeTab === tab.key
                  ? 'bg-sw-primary text-white shadow-sm'
                  : 'text-sw-muted hover:text-sw-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fetchAll()}
            aria-label="Refresh notifications"
            className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-accentSubtle hover:text-sw-text"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-sw-primary transition hover:bg-sw-accentSubtle"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Mark read</span>
            </button>
          )}
        </div>
      </div>

      {notifPerm === 'default' && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-sw-primary/30 bg-sw-primary/10 px-3 py-2">
          <p className="text-[11px] font-medium text-sw-text">
            Get alerts in your phone notification bar
          </p>
          <button
            type="button"
            onClick={async () => {
              const res = await requestSystemNotificationPermission();
              setNotifPerm(res);
            }}
            className="shrink-0 rounded-full bg-sw-primary px-2.5 py-1 text-[11px] font-semibold text-white"
          >
            Enable
          </button>
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sw-border py-8 text-center">
          <Bell className="mx-auto h-6 w-6 text-sw-muted opacity-60" />
          <p className="mt-2 text-xs font-medium text-sw-text">You&apos;re all caught up</p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            Money transfers, shared moments, and reminders appear here in real time.
          </p>
        </div>
      ) : (
        <div className="max-h-[60vh] space-y-1.5 overflow-y-auto pr-0.5 sm:max-h-80">
          {visibleItems.map((item) => {
            const { Icon, bg, color } = getNotificationIcon(item.type);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectItem(item)}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition hover:border-sw-primary/40 ${
                  item.isRead
                    ? 'border-sw-border/60 bg-sw-bg/30 opacity-80'
                    : 'border-sw-primary/30 bg-sw-accentSubtle/40'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${bg} ${color}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-sw-text">{item.title}</p>
                    <span className="shrink-0 text-[10px] text-sw-muted">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-sw-muted">
                    {item.message}
                  </p>
                </div>
                {!item.isRead && (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-sw-primary" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) fetchAll();
        }}
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-sw-border bg-sw-bg text-sw-muted transition hover:border-sw-primary/50 hover:text-sw-text"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-1 text-[10px] font-bold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && !isMobile && (
        <div className="absolute right-0 top-11 z-50 w-96 rounded-2xl border border-sw-border bg-sw-surface p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-sw-text">Notifications &amp; Reminders</h3>
          </div>
          {panelContent}
        </div>
      )}

      {isMobile && (
        <BottomSheet
          isOpen={isOpen}
          title="Notifications & Reminders"
          onClose={() => setIsOpen(false)}
        >
          {panelContent}
        </BottomSheet>
      )}
    </div>
  );
}
