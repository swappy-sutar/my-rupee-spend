import { ArrowLeft, Plus, Sparkles } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';

const NAV_TABS = [
  { to: '/personal-habits', label: 'Dashboard', end: true },
  { to: '/personal-habits/history', label: 'History' },
  { to: '/personal-habits/statistics', label: 'Statistics' },
];

export function HabitHeader({
  title = 'Personal Habits',
  subtitle,
  showBack = true,
  backTo = '/personal-habits',
  onAddClick,
  rightAction = null,
}) {
  const navigate = useNavigate();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {showBack ? (
            <button
              type="button"
              onClick={() => navigate(backTo)}
              aria-label="Go back"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-sw-border bg-sw-surface text-sw-text transition hover:border-sw-primary/50"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <Sparkles className="h-4.5 w-4.5" />
            </span>
          )}
          <div>
            <h1 className="text-xl font-bold tracking-tight text-sw-text sm:text-2xl">
              {title} 🔥
            </h1>
            {subtitle && <p className="text-xs text-sw-muted">{subtitle}</p>}
          </div>
        </div>

        {onAddClick && (
          <button
            type="button"
            onClick={onAddClick}
            style={{ background: 'linear-gradient(135deg, #DB2777 0%, #9333EA 100%)' }}
            className="hidden items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-md shadow-pink-500/25 transition hover:opacity-95 lg:inline-flex"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Log Session</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <nav
          aria-label="Personal Habits navigation"
          className="inline-flex rounded-full border border-pink-500/20 bg-sw-surface/80 p-1 backdrop-blur-sm"
        >
          {NAV_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              style={({ isActive }) =>
                isActive
                  ? { background: 'linear-gradient(135deg, #DB2777 0%, #9333EA 100%)' }
                  : undefined
              }
              className={({ isActive }) =>
                `rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'text-white shadow-sm shadow-pink-500/25'
                    : 'text-sw-muted hover:text-sw-text'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>

        {rightAction}
      </div>
    </div>
  );
}
