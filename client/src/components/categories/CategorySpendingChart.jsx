import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useThemeStore } from '../../store/useThemeStore';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function CategorySpendingChart({ categories }) {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const isDark = resolvedTheme === 'dark';
  const tickColor = isDark ? '#B5AABD' : '#777083';

  const chartData = categories
    .filter((c) => c.totalAmountPaise > 0)
    .slice(0, 8)
    .map((c) => ({
      name: c.name,
      amountRupees: Number((c.totalAmountPaise / 100).toFixed(2)),
      amountPaise: c.totalAmountPaise,
      color: c.color || '#7C3AED',
      percentage: c.percentage,
    }));

  if (chartData.length === 0) {
    return null;
  }

  return (
    <div className="sw-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-sw-text">Category-wise Spending</h3>
          <p className="text-xs text-sw-muted">Top spending categories in INR</p>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 20 }}>
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: tickColor }}
              axisLine={{ stroke: isDark ? '#382D46' : '#EDE7F5' }}
              tickLine={false}
              interval={0}
              angle={-20}
              textAnchor="end"
              height={48}
            />
            <YAxis
              tick={{ fontSize: 11, fill: tickColor }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val) => `₹${val}`}
              width={62}
            />
            <Tooltip
              cursor={{ fill: isDark ? 'rgba(139,92,246,0.12)' : 'rgba(109,40,217,0.08)' }}
              formatter={(_val, _name, item) => [
                `${formatPaiseToINR(item.payload.amountPaise)} (${item.payload.percentage}%)`,
                'Spent',
              ]}
              contentStyle={{
                borderRadius: '12px',
                backgroundColor: isDark ? '#2B2338' : '#FFFFFF',
                border: `1px solid ${isDark ? '#382D46' : '#EDE7F5'}`,
                color: isDark ? '#F9F7FC' : '#211A2B',
                fontSize: '12px',
              }}
              itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
            />
            <Bar dataKey="amountRupees" radius={[6, 6, 0, 0]}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
