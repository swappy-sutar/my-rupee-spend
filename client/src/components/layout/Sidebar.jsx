import {
  BarChart3,
  Compass,
  HandCoins,
  Home,
  LogOut,
  PiggyBank,
  Plus,
  Receipt,
  Settings,
  Tags,
  User,
  Users,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo } from '../ui/BrandLogo';

const SIDEBAR_LINKS = [
  { to: '/', label: 'Dashboard', Icon: Home, end: true },
  { to: '/expenses', label: 'All Expenses', Icon: Receipt },
  { to: '/categories', label: 'Categories', Icon: Tags },
  { to: '/trips', label: 'Travel History', Icon: Compass },
  { to: '/shared-trips', label: 'Shared Trips', Icon: Users },
  { to: '/partner-money', label: 'Partner Money', Icon: HandCoins },
  { to: '/budgets', label: 'Budgets & Recurring', Icon: PiggyBank },
  { to: '/reports', label: 'Financial Reports', Icon: BarChart3 },
  { to: '/profile', label: 'Profile', Icon: User },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

export function Sidebar({ onQuickAdd }) {
  const { user, logoutUser } = useAuthStore();

  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-screen lg:w-64 lg:flex-col lg:border-r lg:border-sw-border lg:bg-sw-surface">
      <div className="flex h-16 shrink-0 items-center border-b border-sw-border px-4">
        <Link to="/" className="block transition hover:opacity-90">
          <BrandLogo size="md" subtitle="Personal & Couple Finance" />
        </Link>
      </div>

      <div className="shrink-0 px-4 py-3">
        <button
          type="button"
          onClick={onQuickAdd}
          className="sw-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Add Expense</span>
        </button>
      </div>

      <nav aria-label="Sidebar navigation" className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {SIDEBAR_LINKS.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            style={({ isActive }) =>
              isActive
                ? { backgroundColor: 'var(--accent-subtle)', color: 'var(--primary)' }
                : undefined
            }
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-sw-accentSubtle font-semibold text-sw-primary'
                  : 'text-sw-muted hover:bg-sw-accentSubtle/50 hover:text-sw-text'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-sw-border p-3.5">
        <div className="mb-2.5 truncate px-1">
          <p className="truncate text-xs font-semibold text-sw-text">{user?.name}</p>
          <p className="truncate text-[11px] text-sw-muted">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={logoutUser}
          className="flex w-full items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
