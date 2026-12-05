import { HandCoins, Home, Plus, Receipt, User, Users } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

const NAV_ITEMS = [
  { to: '/', label: 'Home', Icon: Home, end: true },
  { to: '/expenses', label: 'Expenses', Icon: Receipt },
  { to: '/partner-money', label: 'Partner', Icon: HandCoins },
  { to: '/shared-trips', label: 'Shared', Icon: Users },
  { to: '/profile', label: 'Profile', Icon: User },
];

export function BottomNavigation({ onQuickAdd }) {
  const { pathname } = useLocation();
  const userGender = useAuthStore((s) => s.user?.gender);
  const isIntimacy = pathname.startsWith('/intimacy');
  const isIntimacyForm =
    pathname === '/intimacy/new' || /^\/intimacy\/records\/[^/]+\/edit/.test(pathname);
  const isMenstrual = pathname.startsWith('/menstrual-tracker');
  const isMenstrualForm = pathname === '/menstrual-tracker/log-period' || userGender === 'male';
  const isProfile = pathname.startsWith('/profile');
  const isSettings = pathname.startsWith('/settings');

  return (
    <>
      {isIntimacy && !isIntimacyForm && (
        <Link
          to="/intimacy/new"
          aria-label="Add a moment"
          style={{
            background: 'linear-gradient(135deg, #701D43 0%, #DB2777 52%, #9333EA 100%)',
          }}
          className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-pink-700/35 transition hover:scale-105 active:scale-95 lg:hidden"
        >
          <Plus className="h-6 w-6" />
        </Link>
      )}

      {isMenstrual && !isMenstrualForm && (
        <Link
          to="/menstrual-tracker/log-period"
          aria-label="Log period"
          style={{
            background: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 55%, #FB7185 100%)',
          }}
          className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-pink-600/35 transition hover:scale-105 active:scale-95 lg:hidden"
        >
          <Plus className="h-6 w-6" />
        </Link>
      )}

      {!isIntimacy && !isMenstrual && !isProfile && !isSettings && (
        <button
          type="button"
          onClick={onQuickAdd}
          aria-label="Quick add expense"
          style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #9333EA 100%)' }}
          className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-purple-700/30 transition hover:scale-105 active:scale-95 lg:hidden"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-sw-border bg-sw-surface/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around px-1">
          {NAV_ITEMS.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-medium transition ${
                  isActive ? 'text-sw-primary' : 'text-sw-muted hover:text-sw-text'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                      isActive ? 'bg-sw-accentSubtle' : ''
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}
