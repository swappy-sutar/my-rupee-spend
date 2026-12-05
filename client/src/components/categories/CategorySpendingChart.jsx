import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useThemeStore } from '../../store/useThemeStore';
import { formatPaiseToINR } from '../../utils/formatCurrency';

function CustomTooltip({ active, payload, isDark }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div
      className="rounded-2xl border px-3.5 py-2.5 shadow-xl backdrop-blur-md"
      style={{
        backgroundColor: isDark ? 'rgba(28, 22, 38, 0.94)' : 'rgba(255, 255, 255, 0.96)',
        borderColor: isDark ? 'rgba(139, 92, 246, 0.28)' : '#EDE7F5',
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-semibold text-sw-text">{item.name}</span>
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-sm font-bold text-sw-text">
          {formatPaiseToINR(item.amountPaise)}
        </span>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
          style={{
            backgroundColor: `${item.color}22`,
            color: item.color,
          }}
        >
          {item.percentage}%
        </span>
      </div>
    </div>
  );
}

export function CategorySpendingChart({ categories }) {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const isDark = resolvedTheme === 'dark';
  const tickColor = isDark ? '#B5AABD' : '#777083';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(109, 40, 217, 0.08)';

  const chartData = categories
    .filter((c) => c.totalAmountPaise > 0)
    .slice(0, 8)
    .map((c, idx) => ({
      name: c.name,
      shortName: c.name.length > 13 ? `${c.name.slice(0, 11)}…` : c.name,
      amountRupees: Number((c.totalAmountPaise / 100).toFixed(2)),
      amountPaise: c.totalAmountPaise,
      color: c.color || '#7C3AED',
      percentage: c.percentage,
      gradId: `catBarGrad-${idx}`,
    }));

  if (chartData.length === 0) {
    return null;
  }

  const totalPaise = chartData.reduce((sum, item) => sum + item.amountPaise, 0);

  return (
    <div className="sw-card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-sw-text">Category-wise Spending</h3>
          <p className="text-xs text-sw-muted">Top spending categories in INR</p>
        </div>
        <span className="rounded-full border border-sw-border bg-sw-bg/60 px-3 py-1 text-xs font-semibold text-sw-text">
          Total: {formatPaiseToINR(totalPaise)}
        </span>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 22, right: 8, left: 0, bottom: 4 }}>
            <defs>
              {chartData.map((entry) => (
                <linearGradient key={entry.gradId} id={entry.gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={entry.color} stopOpacity={1} />
                  <stop offset="100%" stopColor={entry.color} stopOpacity={0.55} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tick={false}
              axisLine={{ stroke: isDark ? '#382D46' : '#EDE7F5' }}
              tickLine={false}
              height={8}
            />
            <YAxis
              tick={{ fontSize: 11, fill: tickColor }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val) => (val >= 1000 ? `₹${(val / 1000).toFixed(1)}k` : `₹${val}`)}
              width={54}
            />
            <Tooltip
              cursor={{
                fill: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(109, 40, 217, 0.04)',
                radius: 10,
              }}
              content={<CustomTooltip isDark={isDark} />}
            />
            <Bar dataKey="amountRupees" maxBarSize={44} radius={[10, 10, 4, 4]}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={`url(#${entry.gradId})`} />
              ))}
              <LabelList
                dataKey="amountRupees"
                position="top"
                formatter={(val) => (val >= 1000 ? `₹${(val / 1000).toFixed(1)}k` : `₹${Math.round(val)}`)}
                style={{ fontSize: 10, fontWeight: 600, fill: tickColor }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Clean Ranked Category Breakdown */}
      <div className="grid gap-2 pt-1 sm:grid-cols-2">
        {chartData.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between gap-2 rounded-xl border border-sw-border bg-sw-bg/50 px-3 py-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate font-medium text-sw-text">{item.name}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-semibold text-sw-text">
                {formatPaiseToINR(item.amountPaise)}
              </span>
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                style={{
                  backgroundColor: `${item.color}20`,
                  color: item.color,
                }}
              >
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
