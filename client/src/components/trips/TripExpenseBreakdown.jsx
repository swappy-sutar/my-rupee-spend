import { Unlink } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PAYMENT_METHOD_LABELS } from '../../constants/expenseConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useThemeStore } from '../../store/useThemeStore';
import { formatUtcToTimezone } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';
import { ProgressBar } from '../ui/ProgressBar';

export function TripExpenseBreakdown({ data, onUnlink }) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const isDark = resolvedTheme === 'dark';
  const tickColor = isDark ? '#B5AABD' : '#777083';

  const { totalAmountPaise = 0, expenses = [], breakdown = [] } = data || {};

  if (expenses.length === 0) {
    return (
      <div className="sw-card border-dashed px-4 py-12 text-center text-xs text-sw-muted">
        No expenses linked to this trip yet. Create an expense directly or link an existing one.
      </div>
    );
  }

  const chartData = breakdown.map((b) => ({
    ...b,
    rupees: Number((b.totalAmountPaise / 100).toFixed(2)),
  }));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="sw-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-sw-text">Category Breakdown</h4>
            <span className="text-sm font-bold text-sw-primary">
              Total: {formatPaiseToINR(totalAmountPaise)}
            </span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 16 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} width={56} />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(139,92,246,0.12)' : 'rgba(109,40,217,0.08)' }}
                  contentStyle={{
                    borderRadius: '12px',
                    backgroundColor: isDark ? '#2B2338' : '#FFFFFF',
                    border: `1px solid ${isDark ? '#382D46' : '#EDE7F5'}`,
                    color: isDark ? '#F9F7FC' : '#211A2B',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
                  formatter={(_v, _n, item) => [
                    `${formatPaiseToINR(item.payload.totalAmountPaise)} (${item.payload.percentage}%)`,
                    item.payload.name,
                  ]}
                />
                <Bar dataKey="rupees" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color || '#7C3AED'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sw-card p-4">
          <h4 className="mb-3 text-sm font-semibold text-sw-text">Breakdown Summary</h4>
          <div className="space-y-2.5">
            {breakdown.map((cat) => (
              <div key={cat.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-sw-text">
                    {cat.name} ({cat.count})
                  </span>
                  <span className="font-semibold text-sw-text">
                    {formatPaiseToINR(cat.totalAmountPaise)} ({cat.percentage}%)
                  </span>
                </div>
                <ProgressBar
                  percent={cat.percentage}
                  color={cat.color || '#7C3AED'}
                  heightClass="h-1.5"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="sw-card divide-y divide-sw-border">
        {expenses.map((exp) => (
          <div key={exp.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-sw-text">{exp.title}</p>
              <p className="text-xs text-sw-muted">
                {exp.category?.name || 'Other'} &bull;{' '}
                {PAYMENT_METHOD_LABELS[exp.paymentMethod] || exp.paymentMethod} &bull;{' '}
                {formatUtcToTimezone(exp.expenseDate, userTimezone)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="text-sm font-bold text-sw-text">
                {formatPaiseToINR(exp.amountPaise)}
              </span>
              <button
                type="button"
                onClick={() => onUnlink(exp.id)}
                title="Unlink from trip (keeps original expense)"
                className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
              >
                <Unlink className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
