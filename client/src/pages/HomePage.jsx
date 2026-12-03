import { Database, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { Button } from '../components/ui/Button';
import { APP_CONFIG } from '../constants/appConfig';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { useAuthStore } from '../store/useAuthStore';

export function HomePage() {
  const { apiStatus, healthData, error, refresh } = useHealthCheck();
  const user = useAuthStore((state) => state.user);

  return (
    <section className="space-y-6 pb-20 sm:pb-6">
      <div className="sw-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-sw-text">
              Welcome back, {user?.name || 'User'}
            </h2>
            <p className="mt-1 text-sm text-sw-muted">
              Your my₹spend session is active. Track daily expenses in INR or manage your account.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/expenses" className="sw-btn-primary px-4 py-2 text-xs">
                Open Expenses Ledger
              </Link>
              <Link to="/categories" className="sw-btn-secondary px-4 py-2 text-xs">
                Manage Categories
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge
              status={apiStatus}
              label={
                apiStatus === 'connected'
                  ? 'API Connected'
                  : apiStatus === 'loading'
                    ? 'Checking API...'
                    : 'API Unavailable'
              }
            />
            <Button variant="secondary" size="sm" onClick={refresh}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-sw-border bg-sw-brandSoft p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-sw-text">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Authenticated Profile
            </div>
            <p className="mt-2 text-xs text-sw-muted">{user?.email}</p>
            <Link
              to="/profile"
              className="mt-2 inline-block text-xs font-medium text-sw-primary underline-offset-4 hover:underline"
            >
              Manage profile &amp; password
            </Link>
          </div>

          <div className="rounded-xl border border-sw-border bg-sw-brandSoft p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-sw-text">
              <Server className="h-4 w-4 text-sw-primary" />
              Backend API
            </div>
            <p className="mt-2 text-xs text-sw-muted">
              <code className="rounded bg-sw-surface px-1.5 py-0.5 text-sw-text">
                {APP_CONFIG.apiBaseUrl}
              </code>
            </p>
            {healthData && (
              <p className="mt-1 text-xs text-emerald-500">
                Status: {healthData.status} ({healthData.environment})
              </p>
            )}
            {error && <p className="mt-1 text-xs text-rose-500">{error.message}</p>}
          </div>

          <div className="rounded-xl border border-sw-border bg-sw-brandSoft p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-sw-text">
              <Database className="h-4 w-4 text-sw-primary" />
              Database &amp; Locale
            </div>
            <p className="mt-2 text-xs text-sw-muted">
              MongoDB: <span className="font-medium text-sw-text">{healthData?.database?.status || 'unknown'}</span>
            </p>
            <p className="mt-1 text-xs text-sw-muted">
              {user?.defaultCurrency || 'INR'} &bull; {user?.timezone || 'Asia/Kolkata'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
