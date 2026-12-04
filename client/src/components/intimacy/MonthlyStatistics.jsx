import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LOCATION_LABELS, PROTECTION_LABELS } from '../../constants/intimacyConstants';
import { useThemeStore } from '../../store/useThemeStore';

const ROMANCE_PALETTE = ['#F472B6', '#FB7185', '#C4B5FD', '#DB2777', '#9333EA'];

export function MonthlyStatistics({ statistics }) {
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';

  const axisColor = isDark ? '#B9A6B8' : '#7E5A74';
  const gridColor = isDark ? 'rgba(244, 114, 182, 0.14)' : 'rgba(219, 39, 119, 0.14)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#281B2D' : '#FFFFFF',
    borderColor: isDark ? 'rgba(244, 114, 182, 0.3)' : 'rgba(219, 39, 119, 0.2)',
    borderRadius: '12px',
    color: isDark ? '#F9EAF3' : '#2A1224',
    fontSize: '12px',
  };

  if (!statistics) return null;

  const monthlyData = (statistics.totalByMonth || []).map((m) => ({
    name: m.month,
    count: m.count,
  }));

  const yearlyData = (statistics.totalByYear || []).map((y) => ({
    name: String(y.year),
    count: y.count,
  }));

  const protectionData = (statistics.protectionDistribution || [])
    .filter((p) => p.count > 0)
    .map((p) => ({
      name: PROTECTION_LABELS[p.method] || p.method,
      value: p.count,
    }));

  const locationData = (statistics.locationDistribution || [])
    .filter((l) => l.count > 0)
    .map((l) => ({
      name: LOCATION_LABELS[l.locationType] || l.locationType,
      count: l.count,
    }));

  const roundsData = (statistics.roundsDistribution || []).map((r) => ({
    name: r.rounds === 'not_recorded' ? 'Not Recorded' : `${r.rounds} round${r.rounds === '1' ? '' : 's'}`,
    count: r.count,
  }));

  const moodData = (statistics.moodDistribution || []).map((m) => ({
    name: m.mood,
    count: m.count,
  }));

  const ratingData = (statistics.experienceRatingDistribution || []).map((r) => ({
    name: r.rating,
    count: r.count,
  }));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rm-card p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
            Monthly Activity Trend
          </h3>
          {monthlyData.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--rm-muted)' }}>
              No monthly moments in this range.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Moments" fill="#F472B6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rm-card p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
            Yearly Overview
          </h3>
          {yearlyData.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--rm-muted)' }}>
              No yearly moments in this range.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Moments" fill="#C4B5FD" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rm-card p-4 sm:p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              Protection Overview
            </h3>
            <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
              Missing entries are shown separately as Not Recorded.
            </p>
          </div>
          {protectionData.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--rm-muted)' }}>
              No records in this range.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={protectionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {protectionData.map((entry, idx) => (
                      <Cell key={entry.name} fill={ROMANCE_PALETTE[idx % ROMANCE_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {protectionData.map((entry, idx) => (
              <span
                key={entry.name}
                style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px]"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: ROMANCE_PALETTE[idx % ROMANCE_PALETTE.length] }}
                />
                <span>
                  {entry.name}: {entry.value}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="rm-card space-y-4 p-4 sm:p-5">
          <div>
            <h3 className="mb-2 text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              Secret Spots
            </h3>
            {locationData.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--rm-muted)' }}>
                No locations logged yet.
              </p>
            ) : (
              <div className="space-y-2">
                {locationData.map((loc) => (
                  <div key={loc.name} className="flex items-center justify-between text-xs">
                    <span style={{ color: 'var(--rm-text)' }}>{loc.name}</span>
                    <span
                      className="rounded-full px-2.5 py-0.5 font-semibold"
                      style={{
                        backgroundColor: 'rgba(244, 114, 182, 0.14)',
                        color: 'var(--rm-pink)',
                      }}
                    >
                      {loc.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

            <div className="border-t pt-3" style={{ borderColor: 'var(--rm-border)' }}>
            <h3 className="mb-2 text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              Recorded Rounds
            </h3>
            {roundsData.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--rm-muted)' }}>
                No rounds logged yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {roundsData.map((r) => (
                  <span
                    key={r.name}
                    style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-text)' }}
                    className="rounded-xl border bg-black/10 px-3 py-1 text-xs"
                  >
                    {r.name}: <strong style={{ color: 'var(--rm-pink)' }}>{r.count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mood Distribution & Experience Ratings */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rm-card p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
            Mood Distribution
          </h3>
          {moodData.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--rm-muted)' }}>
              Add mood tags to your moments to see mood trends.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moodData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={90}
                    tick={{ fill: axisColor, fontSize: 11 }}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Moments" fill="#FB7185" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rm-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              Experience Ratings
            </h3>
            {statistics.averageRating && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'rgba(244, 114, 182, 0.14)',
                  color: 'var(--rm-pink)',
                }}
              >
                Avg {statistics.averageRating} / 5
              </span>
            )}
          </div>
          {ratingData.every((r) => r.count === 0) ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--rm-muted)' }}>
              Rate your moments to see your experience breakdown.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Moments" fill="#9333EA" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
