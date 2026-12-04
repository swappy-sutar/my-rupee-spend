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

const PURPLE_PALETTE = ['#6D28D9', '#8B5CF6', '#A78BFA', '#C4B5FD', '#9333EA'];

export function MonthlyStatistics({ statistics }) {
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';

  const axisColor = isDark ? '#B5AABD' : '#777083';
  const gridColor = isDark ? '#382D46' : '#EDE7F5';
  const tooltipStyle = {
    backgroundColor: isDark ? '#211B2B' : '#FFFFFF',
    borderColor: isDark ? '#382D46' : '#EDE7F5',
    borderRadius: '12px',
    color: isDark ? '#F9F7FC' : '#211A2B',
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

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Monthly Records Chart */}
        <div className="sw-card p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-sw-text">Monthly Records</h3>
          {monthlyData.length === 0 ? (
            <p className="py-10 text-center text-xs text-sw-muted">No monthly data for this range.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Records" fill="#7C3AED" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Yearly Comparison */}
        <div className="sw-card p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-sw-text">Yearly Comparison</h3>
          {yearlyData.length === 0 ? (
            <p className="py-10 text-center text-xs text-sw-muted">No yearly data for this range.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Records" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Protection Distribution */}
        <div className="sw-card p-4 sm:p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-sw-text">Protection Distribution</h3>
            <p className="text-[11px] text-sw-muted">
              Missing entries are tracked separately as Not Recorded.
            </p>
          </div>
          {protectionData.length === 0 ? (
            <p className="py-10 text-center text-xs text-sw-muted">No records in this range.</p>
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
                      <Cell key={entry.name} fill={PURPLE_PALETTE[idx % PURPLE_PALETTE.length]} />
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
                className="inline-flex items-center gap-1.5 rounded-full border border-sw-border px-2.5 py-0.5 text-[11px] text-sw-muted"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: PURPLE_PALETTE[idx % PURPLE_PALETTE.length] }}
                />
                <span>
                  {entry.name}: {entry.value}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Location & Rounds Distribution */}
        <div className="sw-card space-y-4 p-4 sm:p-5">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-sw-text">Location Distribution</h3>
            {locationData.length === 0 ? (
              <p className="text-xs text-sw-muted">No location entries recorded.</p>
            ) : (
              <div className="space-y-2">
                {locationData.map((loc) => (
                  <div key={loc.name} className="flex items-center justify-between text-xs">
                    <span className="text-sw-text">{loc.name}</span>
                    <span className="rounded-full bg-sw-accentSubtle px-2.5 py-0.5 font-semibold text-sw-primary">
                      {loc.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-sw-border/70 pt-3">
            <h3 className="mb-2 text-sm font-semibold text-sw-text">Recorded Rounds</h3>
            {roundsData.length === 0 ? (
              <p className="text-xs text-sw-muted">No rounds entries recorded.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {roundsData.map((r) => (
                  <span
                    key={r.name}
                    className="rounded-xl border border-sw-border bg-sw-bg px-3 py-1 text-xs text-sw-text"
                  >
                    {r.name}: <strong className="text-sw-primary">{r.count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
