import {
  Activity,
  BarChart3,
  CalendarDays,
  CalendarHeart,
  Droplets,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/EmptyState';
import { formatYmdDisplay, getFlowLabel, getMoodLabel, getSymptomLabel } from '../utils/cycleUtils';
import { CycleOverviewCard } from './CycleOverviewCard';
import { CycleProgress } from './CycleProgress';
import { CycleStatistics } from './CycleStatistics';
import { PrivacyNotice } from './PrivacyNotice';

export function MenstrualDashboard({ dashboard }) {
  const overview = dashboard?.overview;
  const monthlyOverview = dashboard?.monthlyOverview;
  const recentPeriods = dashboard?.recentActivity?.periods || [];
  const recentSymptoms = dashboard?.recentActivity?.symptoms || [];

  const quickActions = [
    {
      to: overview?.hasOngoingPeriod
        ? `/menstrual-tracker/log-period?edit=${overview.ongoingPeriodId}`
        : '/menstrual-tracker/log-period',
      label: overview?.hasOngoingPeriod ? 'End / Update Ongoing Period' : 'Log Period',
      sub: overview?.hasOngoingPeriod ? 'Period active' : 'Record start & end dates',
      icon: Droplets,
      accent: '#FB7185',
    },
    {
      to: '/menstrual-tracker/symptoms',
      label: 'Log Daily Symptoms',
      sub: 'Physical symptoms, mood & flow',
      icon: Activity,
      accent: '#F472B6',
    },
    {
      to: '/menstrual-tracker/calendar',
      label: 'Cycle Calendar',
      sub: 'Period & estimated windows',
      icon: CalendarDays,
      accent: '#8B5CF6',
    },
    {
      to: '/menstrual-tracker/insights',
      label: 'Cycle Insights',
      sub: 'Trends, charts & phase guide',
      icon: BarChart3,
      accent: '#A78BFA',
    },
  ];

  if (!dashboard?.hasData) {
    return (
      <div className="space-y-5">
        <EmptyState
          icon={CalendarHeart}
          title="Begin Your Private Cycle Journal"
          description="Log your first period start date or today's symptoms to start tracking your cycle patterns, duration, and personal well-being privately."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link
                to="/menstrual-tracker/log-period"
                className="mc-cta inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Log First Period</span>
              </Link>
              <Link
                to="/menstrual-tracker/symptoms"
                className="sw-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>Log Today&apos;s Symptoms</span>
              </Link>
            </div>
          }
        />
        <PrivacyNotice disclaimer={dashboard?.disclaimer} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <CycleOverviewCard overview={overview} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className="mc-card mc-card-hover flex items-center gap-3 p-3.5"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--mc-lavender)', color: action.accent }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                  {action.label}
                </p>
                <p className="truncate text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                  {action.sub}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      <CycleProgress overview={overview} />

      <CycleStatistics monthlyOverview={monthlyOverview} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="mc-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold sm:text-base" style={{ color: 'var(--mc-text)' }}>
              Recent Periods
            </h2>
            <Link
              to="/menstrual-tracker/history"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--mc-primary)' }}
            >
              View All
            </Link>
          </div>
          {recentPeriods.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--mc-muted)' }}>
              No period logs recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentPeriods.map((period) => (
                <Link
                  key={period.id}
                  to={`/menstrual-tracker/log-period?edit=${period.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border p-3 transition hover:opacity-90"
                  style={{ borderColor: 'var(--mc-border)' }}
                >
                  <div>
                    <p className="text-xs font-semibold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                      {formatYmdDisplay(period.startDate)}
                      {period.endDate ? ` – ${formatYmdDisplay(period.endDate)}` : ' (Ongoing)'}
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                      {period.durationDays ? `${period.durationDays} days` : 'Ongoing period'}
                      {period.flow ? ` • Flow: ${getFlowLabel(period.flow)}` : ''}
                    </p>
                  </div>
                  {period.cycleLengthDays && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-primary)' }}
                    >
                      {period.cycleLengthDays}d cycle
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="mc-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold sm:text-base" style={{ color: 'var(--mc-text)' }}>
              Recent Symptom Logs
            </h2>
            <Link
              to="/menstrual-tracker/symptoms"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--mc-primary)' }}
            >
              Log Symptoms
            </Link>
          </div>
          {recentSymptoms.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--mc-muted)' }}>
              No daily symptom logs yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentSymptoms.map((sym) => (
                <Link
                  key={sym.id}
                  to={`/menstrual-tracker/symptoms?date=${sym.date}`}
                  className="block rounded-xl border p-3 transition hover:opacity-90"
                  style={{ borderColor: 'var(--mc-border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                      {formatYmdDisplay(sym.date)}
                    </p>
                    {sym.flow && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-pink)' }}
                      >
                        {getFlowLabel(sym.flow)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {sym.symptoms.slice(0, 3).map((s) => (
                      <span
                        key={s}
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-text)' }}
                      >
                        {getSymptomLabel(s)}
                      </span>
                    ))}
                    {sym.mood.slice(0, 2).map((m) => (
                      <span
                        key={m}
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: 'rgba(244, 114, 182, 0.14)',
                          color: 'var(--mc-pink)',
                        }}
                      >
                        {getMoodLabel(m)}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <PrivacyNotice disclaimer={dashboard?.disclaimer} />
    </div>
  );
}
