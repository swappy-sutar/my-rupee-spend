import { Lock, Moon, Plus, ShieldCheck } from 'lucide-react';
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
        {/* Abstract romantic moon & constellation SVG motif */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 90"
          className="pointer-events-none absolute right-2 top-1 hidden h-20 w-28 opacity-20 sm:block"
        >
          <path
            d="M72 18a22 22 0 1 0 24 34 18 18 0 0 1-24-34Z"
            fill="url(#rmMoonGrad)"
          />
          <circle cx="34" cy="24" r="2" fill="#F472B6" />
          <circle cx="48" cy="14" r="1.5" fill="#C4B5FD" />
          <circle cx="96" cy="22" r="1.8" fill="#FB7185" />
          <path
            d="M22 60c6-9 18-9 24 0 6-9 18-9 24 0"
            fill="none"
            stroke="#F472B6"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.6"
          />
          <defs>
            <linearGradient id="rmMoonGrad" x1="50" y1="15" x2="100" y2="60" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F472B6" />
              <stop offset="1" stopColor="#C4B5FD" />
            </linearGradient>
          </defs>
        </svg>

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

      <div>
        <nav
          aria-label="Intimacy Tracker navigation"
          className="inline-flex flex-wrap items-center gap-1 rounded-2xl p-1"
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
                      boxShadow: '0 4px 14px -4px rgba(219, 39, 119, 0.55)',
                    }
                  : { color: 'var(--rm-muted)' }
              }
              className={({ isActive }) =>
                `shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive ? '' : 'hover:bg-pink-500/15 hover:text-[var(--rm-text)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
