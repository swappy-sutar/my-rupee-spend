import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useThemeStore } from '../../store/useThemeStore';
import { formatPaiseToINR } from '../../utils/formatCurrency';

function ChartCard({ title, subtitle, isLoading, isEmpty, emptyText, children }) {
  return (
    <div className="sw-card p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-sw-text">{title}</h3>
        <p className="text-xs text-sw-muted">{subtitle}</p>
      </div>

      {isLoading ? (
        <div className="h-64 w-full animate-pulse rounded-xl bg-sw-brandSoft" />
      ) : isEmpty ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-sw-border bg-sw-brandSoft/60 text-xs text-sw-muted">
          {emptyText || 'No data available for this period'}
        </div>
      ) : (
        <div className="h-64 w-full">{children}</div>
      )}
    </div>
  );
}

const toRupees = (paise) => Number(((paise || 0) / 100).toFixed(2));

export function DashboardCharts({ charts, isLoading }) {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const isDark = resolvedTheme === 'dark';

  const tickColor = isDark ? '#B5AABD' : '#777083';
  const gridColor = isDark ? '#382D46' : '#EDE7F5';
  const primaryChartColor = isDark ? '#8B5CF6' : '#6D28D9';
  const cursorFill = isDark ? 'rgba(139,92,246,0.12)' : 'rgba(109,40,217,0.08)';
  const tooltipStyle = {
    borderRadius: '12px',
    backgroundColor: isDark ? '#2B2338' : '#FFFFFF',
    border: `1px solid ${isDark ? '#382D46' : '#EDE7F5'}`,
    color: isDark ? '#F9F7FC' : '#211A2B',
    fontSize: '12px',
  };

  const weeklyData = (charts?.weeklySpending || []).map((d) => ({
    ...d,
    rupees: toRupees(d.amountPaise),
  }));
  const hasWeeklyData = weeklyData.some((d) => d.amountPaise > 0);

  const dailyData = (charts?.dailyTrend || []).map((d) => ({
    ...d,
    rupees: toRupees(d.amountPaise),
  }));
  const hasDailyData = dailyData.some((d) => d.amountPaise > 0);

  const categoryData = (charts?.categoryBreakdown || []).map((c) => ({
    ...c,
    rupees: toRupees(c.totalAmountPaise),
  }));
  const hasCategoryData = categoryData.length > 0;

  const monthlyData = (charts?.monthlyTrend || []).map((m) => ({
    ...m,
    rupees: toRupees(m.expensePaise),
  }));
  const hasMonthlyData = monthlyData.some((m) => m.expensePaise > 0);

  const comparisonData = (charts?.incomeVsExpense || []).map((m) => ({
    ...m,
    incomeRupees: toRupees(m.incomePaise),
    expenseRupees: toRupees(m.expensePaise),
  }));
  const hasComparisonData = comparisonData.some(
    (m) => m.incomePaise > 0 || m.expensePaise > 0
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* 1. Weekly Spending Bar Chart */}
        <ChartCard
          title="Weekly Spending"
          subtitle="Current week (Mon–Sun) daily expenses"
          isLoading={isLoading}
          isEmpty={!hasWeeklyData}
          emptyText="No expenses recorded this week"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} width={58} />
              <Tooltip
                cursor={{ fill: cursorFill }}
                contentStyle={tooltipStyle}
                itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
                formatter={(_v, _n, item) => [formatPaiseToINR(item.payload.amountPaise), 'Spent']}
              />
              <Bar dataKey="rupees" fill={primaryChartColor} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 2. Category-wise Pie Chart */}
        <ChartCard
          title="Category-wise Expenses"
          subtitle="Share of spending by category"
          isLoading={isLoading}
          isEmpty={!hasCategoryData}
          emptyText="No categorized expenses in selected period"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                dataKey="rupees"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={2}
              >
                {categoryData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color || primaryChartColor} />
                ))}
              </Pie>
              <Tooltip
                cursor={{ fill: cursorFill }}
                contentStyle={tooltipStyle}
                itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
                formatter={(_v, _n, item) => [
                  `${formatPaiseToINR(item.payload.totalAmountPaise)} (${item.payload.percentage}%)`,
                  item.payload.name,
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: tickColor }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 3. Daily Expense Trend */}
      <ChartCard
        title="Daily Expense Trend"
        subtitle="Day-by-day spending across selected reporting period"
        isLoading={isLoading}
        isEmpty={!hasDailyData}
        emptyText="No daily expenses in selected period"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dailyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="spendArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={primaryChartColor} stopOpacity={0.32} />
                <stop offset="95%" stopColor={primaryChartColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} minTickGap={16} />
            <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} width={58} />
            <Tooltip
              contentStyle={tooltipStyle}
              itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
              formatter={(_v, _n, item) => [
                `${formatPaiseToINR(item.payload.amountPaise)} (${item.payload.count} items)`,
                item.payload.dateYmd,
              ]}
            />
            <Area
              type="monotone"
              dataKey="rupees"
              stroke={primaryChartColor}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#spendArea)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* 4. Income vs Expense Comparison */}
        <ChartCard
          title="Income vs Expense Comparison"
          subtitle="Last 6 months cashflow comparison"
          isLoading={isLoading}
          isEmpty={!hasComparisonData}
          emptyText="Record income or expenses to view cashflow comparison"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} width={58} />
              <Tooltip
                cursor={{ fill: cursorFill }}
                contentStyle={tooltipStyle}
                itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
                formatter={(val, name, item) => [
                  name === 'Income'
                    ? formatPaiseToINR(item.payload.incomePaise)
                    : formatPaiseToINR(item.payload.expensePaise),
                  name,
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: tickColor }} />
              <Bar dataKey="incomeRupees" name="Income" fill="#10B981" radius={[5, 5, 0, 0]} />
              <Bar dataKey="expenseRupees" name="Expense" fill="#F43F5E" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 5. Monthly Spending Trend */}
        <ChartCard
          title="Monthly Spending Trend"
          subtitle="6-month total spending trajectory"
          isLoading={isLoading}
          isEmpty={!hasMonthlyData}
          emptyText="No monthly spending trend data yet"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} width={58} />
              <Tooltip
                cursor={{ fill: cursorFill }}
                contentStyle={tooltipStyle}
                itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
                formatter={(_v, _n, item) => [formatPaiseToINR(item.payload.expensePaise), 'Spent']}
              />
              <Line
                type="monotone"
                dataKey="rupees"
                stroke={primaryChartColor}
                strokeWidth={2.5}
                dot={{ r: 4, fill: primaryChartColor }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
