import { HandCoins, Home, Plus, Receipt, User, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Home', Icon: Home, end: true },
  { to: '/expenses', label: 'Expenses', Icon: Receipt },
  { to: '/partner-money', label: 'Partner', Icon: HandCoins },
  { to: '/shared-trips', label: 'Shared', Icon: Users },
  { to: '/profile', label: 'Profile', Icon: User },
];

export function BottomNavigation({ onQuickAdd }) {
  return (
    <>
      <button
        type="button"
        onClick={onQuickAdd}
        aria-label="Quick add expense"
        style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #9333EA 100%)' }}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-purple-700/30 transition hover:scale-105 active:scale-95 lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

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
