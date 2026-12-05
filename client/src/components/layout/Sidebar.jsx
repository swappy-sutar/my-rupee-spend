import {
  BarChart3,
  CalendarHeart,
  HandCoins,
  Home,
  Lock,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  Receipt,
  Settings,
  Sparkles,
  Tags,
  Users,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo } from '../ui/BrandLogo';

const SIDEBAR_LINKS = [
  { to: '/', label: 'Dashboard', Icon: Home, end: true },
  { to: '/expenses', label: 'All Expenses', Icon: Receipt },
  { to: '/categories', label: 'Categories', Icon: Tags },
  { to: '/shared-trips', label: 'Shared Trips', Icon: Users },
  { to: '/partner-money', label: 'Partner Money', Icon: HandCoins },
  { to: '/budgets', label: 'Budgets & Recurring', Icon: PiggyBank },
  { to: '/reports', label: 'Financial Reports', Icon: BarChart3 },
  { to: '/intimacy', label: 'Our Little Secrets', Icon: Lock },
  { to: '/menstrual-tracker', label: 'Menstrual Cycle Tracker', Icon: CalendarHeart },
  { to: '/personal-habits', label: 'Personal Habits', Icon: Sparkles },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

export function Sidebar({ isCollapsed = false, onToggleCollapse, onQuickAdd }) {
  const { user, logoutUser } = useAuthStore();

  return (
    <aside
      className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-sw-border lg:bg-sw-surface lg:transition-[width] lg:duration-200 ${
        isCollapsed ? 'lg:w-20' : 'lg:w-64'
      }`}
    >
      <div
        className={`flex h-16 shrink-0 items-center border-b border-sw-border ${
          isCollapsed ? 'justify-center px-2' : 'justify-between gap-2 px-4'
        }`}
      >
        {isCollapsed ? (
          <div className="group relative flex h-10 w-10 items-center justify-center">
            <Link
              to="/"
              className="flex items-center justify-center transition-opacity duration-150 group-hover:opacity-0"
            >
              <BrandLogo size="md" showText={false} />
            </Link>
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Open sidebar"
                title="Open sidebar"
                className="absolute inset-0 flex items-center justify-center rounded-xl border border-sw-border bg-sw-bg text-sw-text opacity-0 transition-opacity duration-150 hover:border-sw-primary/50 group-hover:opacity-100 focus-visible:opacity-100"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <>
            <Link to="/" className="block min-w-0 transition hover:opacity-90">
              <BrandLogo size="md" subtitle="Personal Finance" />
            </Link>

            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Close sidebar"
                title="Close sidebar"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sw-border bg-sw-bg text-sw-muted transition hover:border-sw-primary/50 hover:text-sw-text"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        )}
      </div>

      <div className={`shrink-0 py-3 ${isCollapsed ? 'flex justify-center px-2' : 'px-4'}`}>
        <button
          type="button"
          onClick={onQuickAdd}
          title="Add Expense"
          aria-label="Add Expense"
          className={`sw-btn-primary flex items-center justify-center gap-2 text-sm shadow-sm transition ${
            isCollapsed ? 'h-10 w-10 rounded-xl px-0' : 'w-full py-2.5 px-4'
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Add Expense</span>}
        </button>
      </div>

      <nav
        aria-label="Sidebar navigation"
        className={`flex-1 overflow-y-auto pb-3 ${isCollapsed ? 'space-y-1.5 px-2' : 'space-y-0.5 px-3'}`}
      >
        {SIDEBAR_LINKS.map(({ to, label, Icon, end }) => {
          const displayLabel =
            to === '/menstrual-tracker' && user?.gender === 'male' ? "Partner's Cycle" : label;
          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={isCollapsed ? displayLabel : undefined}
              style={({ isActive }) =>
                isActive
                  ? { backgroundColor: 'var(--accent-subtle)', color: 'var(--primary)' }
                  : undefined
              }
              className={({ isActive }) =>
                `flex items-center rounded-xl text-sm font-medium transition ${
                  isCollapsed
                    ? 'mx-auto h-10 w-10 justify-center px-0'
                    : 'gap-3 px-3.5 py-2'
                } ${
                  isActive
                    ? 'bg-sw-accentSubtle font-semibold text-sw-primary'
                    : 'text-sw-muted hover:bg-sw-accentSubtle/50 hover:text-sw-text'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span className="truncate">{displayLabel}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-sw-border p-3">
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            <NavLink
              to="/profile"
              title={user?.name || 'Profile'}
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white transition ${
                  isActive ? 'ring-2 ring-sw-primary ring-offset-2 ring-offset-sw-surface' : 'hover:opacity-90'
                }`
              }
              style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #DB2777 100%)' }}
            >
              {(user?.name?.[0] || 'U').toUpperCase()}
            </NavLink>
            <button
              type="button"
              onClick={logoutUser}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-400 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-sw-border bg-sw-bg/60 p-2">
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1 transition ${
                  isActive ? 'bg-sw-accentSubtle/70' : 'hover:bg-sw-accentSubtle/40'
                }`
              }
            >
              <span
                style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #DB2777 100%)' }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
              >
                {(user?.name?.[0] || 'U').toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-sw-text">{user?.name || 'Profile'}</p>
                <p className="truncate text-[10px] text-sw-muted">View profile</p>
              </div>
            </NavLink>
            <button
              type="button"
              onClick={logoutUser}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-400 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
