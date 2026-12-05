import { ArrowLeft, Lock, Plus, ShieldCheck } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { INTIMACY_NAV_ITEMS } from '../../constants/intimacyConstants';

export function RomanceHeader({
  title = 'Our Little Secrets ❤️',
  subtitle = 'A private space for your special moments.',
  showAddButton = true,
}) {
  const navigate = useNavigate();

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
        className="hidden items-center gap-1.5 text-xs font-medium transition hover:opacity-80 lg:inline-flex"
        style={{ color: 'var(--rm-muted)' }}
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
              backgroundColor: 'var(--rm-card)',
              borderColor: 'var(--rm-border)',
              color: 'var(--rm-text)',
            }}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="truncate text-xl font-bold tracking-tight sm:text-2xl"
                style={{ color: 'var(--rm-text)' }}
              >
                {title}
              </h1>
              <span
                className="hidden items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold lg:inline-flex"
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
            <p className="mt-0.5 hidden text-sm lg:block" style={{ color: 'var(--rm-muted)' }}>
              {subtitle}
            </p>
          </div>
        </div>

        {showAddButton && (
          <Link
            to="/intimacy/new"
            className="rm-cta hidden shrink-0 items-center gap-1.5 px-4 py-2 text-sm font-semibold lg:inline-flex"
          >
            <Plus className="h-4 w-4" />
            <span>Add a Moment</span>
          </Link>
        )}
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
