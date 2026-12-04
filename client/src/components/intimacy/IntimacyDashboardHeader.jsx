import { Lock, Plus } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { INTIMACY_NAV_ITEMS } from '../../constants/intimacyConstants';

export function IntimacyDashboardHeader({
  title = 'Intimacy Tracker',
  subtitle = 'Your private moments journal',
  showAddButton = true,
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-sw-text sm:text-2xl">{title}</h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-sw-primary/25 bg-sw-accentSubtle px-2.5 py-0.5 text-[11px] font-semibold text-sw-primary">
              <Lock className="h-3 w-3" />
              <span>Private</span>
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sw-muted sm:text-sm">{subtitle}</p>
        </div>

        {showAddButton && (
          <Link
            to="/intimacy/new"
            className="sw-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Record</span>
          </Link>
        )}
      </div>

      <nav
        aria-label="Intimacy Tracker navigation"
        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-sw-border bg-sw-surface p-1.5"
      >
        {INTIMACY_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            style={({ isActive }) =>
              isActive
                ? { backgroundColor: 'var(--primary)', color: '#ffffff' }
                : undefined
            }
            className={({ isActive }) =>
              `shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                isActive ? 'shadow-sm' : 'text-sw-muted hover:bg-sw-accentSubtle/50 hover:text-sw-text'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
