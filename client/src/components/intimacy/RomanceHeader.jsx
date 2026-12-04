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
    <div className="space-y-3.5">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
        className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:opacity-80"
        style={{ color: 'var(--rm-muted)' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Go Back</span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--rm-text)' }}>
              {title}
            </h1>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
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
          <p className="mt-0.5 text-xs sm:text-sm" style={{ color: 'var(--rm-muted)' }}>
            {subtitle}
          </p>
        </div>

        {showAddButton && (
          <Link
            to="/intimacy/new"
            className="rm-cta inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold sm:text-sm"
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
