import mongoose from 'mongoose';
import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Expense } from '../models/Expense.js';
import { Income } from '../models/Income.js';
import { getReportingPeriodRange, getZonedDateParts, parseDateBoundaryToUtc } from '../utils/dateTz.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id;
}

function getMonthKeyRange(year, month) {
  const paddedMonth = String(month).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    ym: `${year}-${paddedMonth}`,
    label: `${SHORT_MONTHS[month - 1]} ${String(year).slice(-2)}`,
    startYmd: `${year}-${paddedMonth}-01`,
    endYmd: `${year}-${paddedMonth}-${String(lastDay).padStart(2, '0')}`,
  };
}

function buildRecentMonths(now, timeZone, count = 6) {
  const { year, month } = getZonedDateParts(now, timeZone);
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    months.push(getMonthKeyRange(d.getUTCFullYear(), d.getUTCMonth() + 1));
  }
  return months;
}

function enumerateDateKeys(startYmd, endYmd, maxDays = 62) {
  const keys = [];
  const start = new Date(`${startYmd}T00:00:00.000Z`);
  const end = new Date(`${endYmd}T00:00:00.000Z`);
  for (let d = new Date(start); d <= end && keys.length < maxDays; d.setUTCDate(d.getUTCDate() + 1)) {
    const ymd = d.toISOString().slice(0, 10);
    keys.push({
      dateYmd: ymd,
      label: `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]}`,
      weekday: SHORT_WEEKDAYS[d.getUTCDay()],
    });
  }
  return keys;
}

export async function getDashboardAnalytics(
  userId,
  { period = 'this_month', startDate, endDate } = {},
  userTimezone = 'Asia/Kolkata',
  now = new Date()
) {
  const uid = toObjectId(userId);
  const range = getReportingPeriodRange(period, { startDate, endDate, now }, userTimezone);
  const weekRange = getReportingPeriodRange('this_week', { now }, userTimezone);
  const currentMonthRange = getReportingPeriodRange('this_month', { now }, userTimezone);
  const previousMonthRange = getReportingPeriodRange('last_month', { now }, userTimezone);

  const recentMonths = buildRecentMonths(now, userTimezone, 6);
  const sixMonthStartUtc = parseDateBoundaryToUtc(recentMonths[0].startYmd, 'start', userTimezone);
  const sixMonthEndUtc = parseDateBoundaryToUtc(
    recentMonths[recentMonths.length - 1].endYmd,
    'end',
    userTimezone
  );

  const [
    periodExpenseTotalAgg,
    periodIncomeTotalAgg,
    periodCategoryAgg,
    periodDailyAgg,
    weeklyDailyAgg,
    monthlyExpenseAgg,
    monthlyIncomeAgg,
    currentMonthExpenseAgg,
    previousMonthExpenseAgg,
    currentMonthIncomeAgg,
    previousMonthIncomeAgg,
    activeBudget,
    userCategories,
  ] = await Promise.all([
    // 1. Selected period total expenses
    Expense.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          expenseDate: { $gte: range.startUtc, $lte: range.endUtc },
        },
      },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
    ]),

    // 2. Selected period total income
    Income.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          incomeDate: { $gte: range.startUtc, $lte: range.endUtc },
        },
      },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
    ]),

    // 3. Selected period category breakdown
    Expense.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          expenseDate: { $gte: range.startUtc, $lte: range.endUtc },
        },
      },
      {
        $group: {
          _id: '$categoryId',
          totalAmountPaise: { $sum: '$amountPaise' },
          expenseCount: { $sum: 1 },
        },
      },
      { $sort: { totalAmountPaise: -1 } },
    ]),

    // 4. Selected period daily expense trend
    Expense.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          expenseDate: { $gte: range.startUtc, $lte: range.endUtc },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$expenseDate', timezone: userTimezone },
          },
          totalAmountPaise: { $sum: '$amountPaise' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // 5. Current week Mon-Sun daily spending
    Expense.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          expenseDate: { $gte: weekRange.startUtc, $lte: weekRange.endUtc },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$expenseDate', timezone: userTimezone },
          },
          totalAmountPaise: { $sum: '$amountPaise' },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // 6. 6-month expense trend
    Expense.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          expenseDate: { $gte: sixMonthStartUtc, $lte: sixMonthEndUtc },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$expenseDate', timezone: userTimezone },
          },
          totalAmountPaise: { $sum: '$amountPaise' },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // 7. 6-month income trend
    Income.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          incomeDate: { $gte: sixMonthStartUtc, $lte: sixMonthEndUtc },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$incomeDate', timezone: userTimezone },
          },
          totalAmountPaise: { $sum: '$amountPaise' },
        },
      },
      { $sort: { _id: 1 } },
    ]),

    // 8. Current month expense total
    Expense.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          expenseDate: { $gte: currentMonthRange.startUtc, $lte: currentMonthRange.endUtc },
        },
      },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
    ]),

    // 9. Previous month expense total
    Expense.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          expenseDate: { $gte: previousMonthRange.startUtc, $lte: previousMonthRange.endUtc },
        },
      },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
    ]),

    // 10. Current month income total
    Income.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          incomeDate: { $gte: currentMonthRange.startUtc, $lte: currentMonthRange.endUtc },
        },
      },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
    ]),

    // 11. Previous month income total
    Income.aggregate([
      {
        $match: {
          createdBy: uid,
          isDeleted: false,
          incomeDate: { $gte: previousMonthRange.startUtc, $lte: previousMonthRange.endUtc },
        },
      },
      { $group: { _id: null, totalPaise: { $sum: '$amountPaise' } } },
    ]),

    // 12. Overall monthly budget
    Budget.findOne({ userId: uid, categoryId: null, period: 'monthly', isActive: true }),

    // 13. User categories for metadata lookup
    Category.find({ userId: uid }).select('name slug icon color type'),
  ]);

  const totalExpensePaise = periodExpenseTotalAgg[0]?.totalPaise || 0;
  const totalIncomePaise = periodIncomeTotalAgg[0]?.totalPaise || 0;
  const netSavingsPaise = totalIncomePaise - totalExpensePaise;
  const avgDailySpendingPaise = Math.round(totalExpensePaise / range.dayCount);

  const currentMonthExpensePaise = currentMonthExpenseAgg[0]?.totalPaise || 0;
  const previousMonthExpensePaise = previousMonthExpenseAgg[0]?.totalPaise || 0;
  const currentMonthIncomePaise = currentMonthIncomeAgg[0]?.totalPaise || 0;
  const previousMonthIncomePaise = previousMonthIncomeAgg[0]?.totalPaise || 0;

  const monthlyBudgetPaise = activeBudget?.limitPaise || 0;
  const remainingBudgetPaise =
    monthlyBudgetPaise > 0 ? monthlyBudgetPaise - currentMonthExpensePaise : null;

  const categoryLookup = new Map(
    userCategories.map((c) => [
      c._id ? c._id.toString() : c.id,
      {
        id: c._id ? c._id.toString() : c.id,
        name: c.name,
        slug: c.slug,
        icon: c.icon,
        color: c.color,
      },
    ])
  );

  const categoryBreakdown = periodCategoryAgg.map((row) => {
    const catId = String(row._id);
    const meta = categoryLookup.get(catId) || {
      id: catId,
      name: 'Other',
      slug: 'other',
      icon: 'tag',
      color: '#64748B',
    };
    const percentage =
      totalExpensePaise > 0
        ? Math.round((row.totalAmountPaise * 1000) / totalExpensePaise) / 10
        : 0;

    return {
      ...meta,
      totalAmountPaise: row.totalAmountPaise,
      expenseCount: row.expenseCount,
      percentage,
    };
  });

  const highestCategory = categoryBreakdown[0] || null;

  // Weekly 7-day bar chart
  const weeklyMap = new Map(weeklyDailyAgg.map((d) => [d._id, d.totalAmountPaise]));
  const weeklyDays = enumerateDateKeys(weekRange.startYmd, weekRange.endYmd, 7);
  const weeklySpending = weeklyDays.map((d) => ({
    dateYmd: d.dateYmd,
    label: d.weekday,
    amountPaise: weeklyMap.get(d.dateYmd) || 0,
  }));
  const weeklyTotalExpensePaise = weeklySpending.reduce((sum, d) => sum + d.amountPaise, 0);

  // Daily expense trend (fill missing calendar days when range <= 62 days)
  const dailyMap = new Map(periodDailyAgg.map((d) => [d._id, d]));
  const dailyTrend =
    range.dayCount <= 62
      ? enumerateDateKeys(range.startYmd, range.endYmd, 62).map((d) => ({
          dateYmd: d.dateYmd,
          label: d.label,
          amountPaise: dailyMap.get(d.dateYmd)?.totalAmountPaise || 0,
          count: dailyMap.get(d.dateYmd)?.count || 0,
        }))
      : periodDailyAgg.map((d) => ({
          dateYmd: d._id,
          label: d._id,
          amountPaise: d.totalAmountPaise,
          count: d.count,
        }));

  // Highest spending days in selected period
  const highestSpendingDays = [...periodDailyAgg]
    .sort((a, b) => b.totalAmountPaise - a.totalAmountPaise)
    .slice(0, 3)
    .map((d) => ({
      dateYmd: d._id,
      totalAmountPaise: d.totalAmountPaise,
      count: d.count,
    }));

  // Monthly trend & Income vs Expense 6-month series
  const monthlyExpenseMap = new Map(monthlyExpenseAgg.map((m) => [m._id, m.totalAmountPaise]));
  const monthlyIncomeMap = new Map(monthlyIncomeAgg.map((m) => [m._id, m.totalAmountPaise]));

  const monthlyTrend = recentMonths.map((m) => ({
    monthYm: m.ym,
    label: m.label,
    expensePaise: monthlyExpenseMap.get(m.ym) || 0,
  }));

  const incomeVsExpense = recentMonths.map((m) => {
    const incomePaise = monthlyIncomeMap.get(m.ym) || 0;
    const expensePaise = monthlyExpenseMap.get(m.ym) || 0;
    return {
      monthYm: m.ym,
      label: m.label,
      incomePaise,
      expensePaise,
      savingsPaise: incomePaise - expensePaise,
    };
  });

  const expenseDeltaPaise = currentMonthExpensePaise - previousMonthExpensePaise;
  const expenseDeltaPercent =
    previousMonthExpensePaise > 0
      ? Math.round((expenseDeltaPaise * 1000) / previousMonthExpensePaise) / 10
      : null;

  return {
    range: {
      period: range.period,
      timeZone: range.timeZone,
      startYmd: range.startYmd,
      endYmd: range.endYmd,
      startUtc: range.startUtc.toISOString(),
      endUtc: range.endUtc.toISOString(),
      dayCount: range.dayCount,
    },
    metrics: {
      totalIncomePaise,
      totalExpensePaise,
      netSavingsPaise,
      monthlyBudgetPaise,
      remainingBudgetPaise,
      avgDailySpendingPaise,
      highestCategory,
    },
    comparison: {
      currentMonthExpensePaise,
      previousMonthExpensePaise,
      expenseDeltaPaise,
      expenseDeltaPercent,
      currentMonthIncomePaise,
      previousMonthIncomePaise,
      monthlySavingsPaise: currentMonthIncomePaise - currentMonthExpensePaise,
      weeklyTotalExpensePaise,
      highestSpendingDays,
    },
    charts: {
      weeklySpending,
      dailyTrend,
      categoryBreakdown,
      monthlyTrend,
      incomeVsExpense,
    },
  };
}
