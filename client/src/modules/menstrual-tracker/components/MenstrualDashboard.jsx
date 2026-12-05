import {
  CalendarHeart,
  Eye,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useAuthStore } from '../../../store/useAuthStore';
import { formatYmdDisplay, getFlowLabel, getMoodLabel, getSymptomLabel } from '../utils/cycleUtils';
import { CycleInsights } from './CycleInsights';
import { CycleOverviewCard } from './CycleOverviewCard';
import { CycleProgress } from './CycleProgress';
import { CycleStatistics } from './CycleStatistics';
import { PrivacyNotice } from './PrivacyNotice';

export function MenstrualDashboard({ dashboard, insights = null }) {
  const user = useAuthStore((s) => s.user);
  const isReadOnly = Boolean(dashboard?.isReadOnly || user?.gender === 'male');
  const overview = dashboard?.overview;
  const monthlyOverview = dashboard?.monthlyOverview;
  const recentPeriods = dashboard?.recentActivity?.periods || [];
  const recentSymptoms = dashboard?.recentActivity?.symptoms || [];

  if (!dashboard?.hasData) {
    return (
      <div className="space-y-5">
        <EmptyState
          icon={CalendarHeart}
          title={
            isReadOnly
              ? dashboard?.noPartner
                ? 'No Partner Connected'
                : `${dashboard?.ownerName || 'Partner'} Has No Logs Yet`
              : 'Begin Your Private Cycle Journal'
          }
          description={
            isReadOnly
              ? dashboard?.noPartner
                ? 'Connect with your partner in Partner Money to view her cycle insights here.'
                : 'Once your partner logs her period or symptoms, her cycle overview will appear here in read-only mode.'
              : "Log your first period start date or today's symptoms to start tracking your cycle patterns, duration, and personal well-being privately."
          }
          action={
            isReadOnly ? (
              dashboard?.noPartner ? (
                <Link
                  to="/partner-money"
                  className="mc-cta inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm"
                >
                  Connect Partner
                </Link>
              ) : null
            ) : (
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
            )
          }
        />
        <PrivacyNotice disclaimer={dashboard?.disclaimer} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {isReadOnly && (
        <div
          className="mc-card flex items-center justify-between gap-2 px-4 py-2.5 text-xs"
          style={{ borderColor: 'var(--mc-border)' }}
        >
          <span
            className="inline-flex items-center gap-2 font-medium"
            style={{ color: 'var(--mc-text)' }}
          >
            <Eye className="h-4 w-4" style={{ color: 'var(--mc-primary)' }} />
            Viewing {dashboard?.ownerName || 'Partner'}&apos;s Cycle
          </span>
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
            style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-primary)' }}
          >
            Read-only
          </span>
        </div>
      )}

      <CycleOverviewCard overview={overview} />

      <CycleProgress overview={overview} />

      <CycleStatistics monthlyOverview={monthlyOverview} statistics={insights?.statistics} />

      {insights && <CycleInsights insights={insights} embedded />}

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
              {recentPeriods.map((period) => {
                const content = (
                  <>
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
                  </>
                );
                return isReadOnly ? (
                  <div
                    key={period.id}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3"
                    style={{ borderColor: 'var(--mc-border)' }}
                  >
                    {content}
                  </div>
                ) : (
                  <Link
                    key={period.id}
                    to={`/menstrual-tracker/log-period?edit=${period.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3 transition hover:opacity-90"
                    style={{ borderColor: 'var(--mc-border)' }}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="mc-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold sm:text-base" style={{ color: 'var(--mc-text)' }}>
              Recent Symptom Logs
            </h2>
            {!isReadOnly && (
              <Link
                to="/menstrual-tracker/symptoms"
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--mc-primary)' }}
              >
                Log Symptoms
              </Link>
            )}
          </div>
          {recentSymptoms.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--mc-muted)' }}>
              No daily symptom logs yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentSymptoms.map((sym) => {
                const symContent = (
                  <>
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
                  </>
                );
                return isReadOnly ? (
                  <div
                    key={sym.id}
                    className="block rounded-xl border p-3"
                    style={{ borderColor: 'var(--mc-border)' }}
                  >
                    {symContent}
                  </div>
                ) : (
                  <Link
                    key={sym.id}
                    to={`/menstrual-tracker/symptoms?date=${sym.date}`}
                    className="block rounded-xl border p-3 transition hover:opacity-90"
                    style={{ borderColor: 'var(--mc-border)' }}
                  >
                    {symContent}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <PrivacyNotice disclaimer={dashboard?.disclaimer} />
    </div>
  );
}
