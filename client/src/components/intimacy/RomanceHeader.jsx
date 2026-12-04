import { Heart, Lock, Moon, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { INTIMACY_NAV_ITEMS } from '../../constants/intimacyConstants';

export function RomanceHeader({
  title = 'Our Little Secrets ❤️',
  subtitle = 'A private space for your special moments.',
  showAddButton = true,
}) {
  return (
    <div className="space-y-3.5">
      <div className="rm-card relative overflow-hidden p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-35 blur-2xl"
          style={{ background: 'radial-gradient(circle, #F472B6 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-3 hidden items-center gap-2 opacity-20 sm:flex"
          style={{ color: 'var(--rm-pink)' }}
        >
          <Sparkles className="h-4 w-4" />
          <Heart className="h-3.5 w-3.5 fill-current" />
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-purple-500/20 text-pink-400">
                <Moon className="h-4 w-4" />
              </span>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl" style={{ color: 'var(--rm-text)' }}>
                {title}
              </h1>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--rm-muted)' }}>
              {subtitle}
            </p>
            <div className="pt-1">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'rgba(244, 114, 182, 0.12)',
                  color: 'var(--rm-pink)',
                  border: '1px solid rgba(244, 114, 182, 0.25)',
                }}
              >
                <ShieldCheck className="h-3 w-3" />
                <span>Your Memories, Your Privacy</span>
                <Lock className="h-2.5 w-2.5" />
              </span>
            </div>
          </div>

          {showAddButton && (
            <Link
              to="/intimacy/new"
              className="rm-cta inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Add a Moment</span>
            </Link>
          )}
        </div>
      </div>

      <nav
        aria-label="Intimacy Tracker navigation"
        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl p-1.5"
        style={{
          backgroundColor: 'var(--rm-card)',
          border: '1px solid var(--rm-border)',
        }}
      >
        {INTIMACY_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            style={({ isActive }) =>
              isActive
                ? {
                    background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                    color: '#ffffff',
                  }
                : { color: 'var(--rm-muted)' }
            }
            className="shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition hover:opacity-90"
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
