import { CalendarHeart, Lock, Plus, Sparkles } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { MENSTRUAL_NAV_ITEMS } from '../constants/menstrualConstants';

export function MenstrualHeader({
  title = 'Menstrual Cycle Tracker',
  subtitle = 'Calm, private cycle wellness & symptom tracking.',
  showLogButton = true,
}) {
  return (
    <div className="space-y-3.5">
      <div className="mc-card relative overflow-hidden p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-35 blur-2xl"
          style={{
            background: 'radial-gradient(circle, #F472B6 0%, #8B5CF6 60%, transparent 75%)',
          }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.18), rgba(244, 114, 182, 0.2))',
                  color: 'var(--mc-pink)',
                }}
              >
                <CalendarHeart className="h-4.5 w-4.5" />
              </span>
              <h1
                className="text-xl font-bold tracking-tight sm:text-2xl"
                style={{ color: 'var(--mc-text)' }}
              >
                {title}
              </h1>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--mc-muted)' }}>
              {subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--mc-lavender)',
                  color: 'var(--mc-primary)',
                  border: '1px solid var(--mc-border)',
                }}
              >
                <Lock className="h-3 w-3" />
                <span>Private Owner-Only Space</span>
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: 'rgba(244, 114, 182, 0.12)',
                  color: 'var(--mc-pink)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                <span>Asia/Kolkata Dates</span>
              </span>
            </div>
          </div>

          {showLogButton && (
            <Link
              to="/menstrual-tracker/log-period"
              className="mc-cta inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Log Period</span>
            </Link>
          )}
        </div>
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
