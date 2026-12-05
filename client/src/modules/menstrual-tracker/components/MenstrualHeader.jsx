import { ArrowLeft, Plus } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MENSTRUAL_NAV_ITEMS } from '../constants/menstrualConstants';

export function MenstrualHeader({
  title = 'Menstrual Cycle Tracker',
  subtitle = 'Calm, private cycle wellness & symptom tracking.',
  showLogButton = true,
}) {
  const navigate = useNavigate();

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
        className="hidden items-center gap-1.5 text-xs font-medium transition hover:opacity-80 lg:inline-flex"
        style={{ color: 'var(--mc-muted)' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Go Back</span>
      </button>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
            aria-label="Go Back"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition hover:opacity-80 lg:hidden"
            style={{
              backgroundColor: 'var(--mc-surface)',
              borderColor: 'var(--mc-border)',
              color: 'var(--mc-text)',
            }}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h1
              className="truncate text-xl font-bold tracking-tight sm:text-2xl"
              style={{ color: 'var(--mc-text)' }}
            >
              {title}
            </h1>
            <p className="mt-0.5 hidden text-sm lg:block" style={{ color: 'var(--mc-muted)' }}>
              {subtitle}
            </p>
          </div>
        </div>

        {showLogButton && (
          <Link
            to="/menstrual-tracker/log-period"
            className="mc-cta hidden shrink-0 items-center gap-1.5 px-4 py-2 text-sm font-semibold lg:inline-flex"
          >
            <Plus className="h-4 w-4" />
            <span>Log Period</span>
          </Link>
        )}
      </div>

      <nav
        aria-label="Menstrual Cycle Tracker navigation"
        className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl p-1"
        style={{
          backgroundColor: 'var(--mc-surface)',
          border: '1px solid var(--mc-border)',
        }}
      >
        {MENSTRUAL_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            style={({ isActive }) =>
              isActive
                ? {
                    background: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)',
                    color: '#ffffff',
                  }
                : { color: 'var(--mc-muted)' }
            }
            className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition hover:opacity-90 sm:text-sm"
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
