import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useThemeStore } from '../../store/useThemeStore';
import { toDateInputValue } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function SpendingChart({
  weeklySpending = [],
  weeklyTotalPaise = 0,
  avgDailyPaise = 0,
  timeZone = 'Asia/Kolkata',
}) {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const isDark = resolvedTheme === 'dark';
  const todayYmd = toDateInputValue(null, timeZone);

  const chartData = weeklySpending.map((d) => ({
    ...d,
    rupees: Number(((d.amountPaise || 0) / 100).toFixed(2)),
    isToday: d.dateYmd === todayYmd,
  }));

  const hasData = chartData.some((d) => d.amountPaise > 0);
  const tickColor = isDark ? '#B5AABD' : '#777083';

  return (
    <div className="sw-card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-sw-text">Weekly Spending</h3>
          <p className="text-[11px] text-sw-muted">Monday to Sunday &bull; Today highlighted</p>
        </div>

        <div className="text-right">
          <p className="text-sm font-bold text-sw-text">{formatPaiseToINR(weeklyTotalPaise)}</p>
          <p className="text-[11px] text-sw-muted">
            Avg {formatPaiseToINR(avgDailyPaise)}/day
          </p>
        </div>
      </div>

      {!hasData ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-sw-border bg-sw-bg text-xs text-sw-muted">
          No expenses logged this week
        </div>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
              <XAxis
                dataKey="label"
                interval={0}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: tickColor }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: tickColor }}
                tickFormatter={(v) => `₹${v}`}
              />
              <Tooltip
                cursor={{
                  fill: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(109, 40, 217, 0.05)',
                  radius: 8,
                }}
                contentStyle={{
                  backgroundColor: isDark ? '#2B2338' : '#FFFFFF',
                  borderColor: isDark ? '#382D46' : '#EDE7F5',
                  borderRadius: '12px',
                  color: isDark ? '#F9F7FC' : '#211A2B',
                  fontSize: '12px',
                }}
                labelStyle={{
                  color: isDark ? '#B5AABD' : '#777083',
                  fontSize: '11px',
                  marginBottom: '2px',
                }}
                itemStyle={{
                  color: isDark ? '#F9F7FC' : '#211A2B',
                  fontWeight: 600,
                }}
                formatter={(_v, _n, item) => [
                  formatPaiseToINR(item.payload.amountPaise),
                  item.payload.isToday ? 'Today' : item.payload.label,
                ]}
              />
              <Bar dataKey="rupees" radius={[8, 8, 4, 4]} maxBarSize={36}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.dateYmd}
                    fill={
                      entry.isToday
                        ? isDark
                          ? '#6D28D9'
                          : '#5B21B6'
                        : isDark
                          ? '#A78BFA'
                          : '#8B5CF6'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
