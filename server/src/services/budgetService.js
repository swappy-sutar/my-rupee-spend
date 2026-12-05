import mongoose from 'mongoose';
import { ERROR_CODES } from '../constants/httpStatus.js';
import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Expense } from '../models/Expense.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/AppError.js';
import { getReportingPeriodRange } from '../utils/dateTz.js';

const PERIOD_TO_RANGE_KEY = {
  weekly: 'this_week',
  monthly: 'this_month',
  yearly: 'this_year',
};

function toObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id;
}

export async function getMonthlyOverallBudget(userId) {
  const budget = await Budget.findOne({
    userId,
    categoryId: null,
    period: 'monthly',
    isActive: true,
  });
  return budget ? budget.toJSON() : null;
}

export async function upsertMonthlyOverallBudget(userId, { limitPaise, name, alertThresholdPercent }) {
  const budget = await Budget.findOneAndUpdate(
    { userId, categoryId: null, period: 'monthly' },
    {
      $set: {
        limitPaise,
        name: name || 'Monthly Overall Budget',
        alertThresholdPercent: alertThresholdPercent ?? 80,
        isActive: true,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );
  return budget.toJSON();
}

export async function createBudget(userId, payload) {
  let categoryName = null;
  if (payload.categoryId) {
    const category = await Category.findOne({
      _id: payload.categoryId,
      userId,
      type: 'expense',
      isArchived: false,
    });
    if (!category) {
      throw new BadRequestError('Selected category does not exist or is unavailable');
    }
    categoryName = category.name;
  }

  const existing = await Budget.findOne({
    userId,
    categoryId: payload.categoryId || null,
    period: payload.period,
    isActive: true,
  });
  if (existing) {
    throw new ConflictError(
      `An active ${payload.period} budget already exists for ${categoryName || 'Overall Spending'}`,
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  const budget = await Budget.create({
    userId,
    name: payload.name || (categoryName ? `${categoryName} (${payload.period})` : `Overall (${payload.period})`),
    categoryId: payload.categoryId || null,
    period: payload.period,
    limitPaise: payload.limitPaise,
    alertThresholdPercent: payload.alertThresholdPercent ?? 80,
    isActive: true,
  });

  return budget.toJSON();
}

export async function updateBudget(userId, budgetId, payload) {
  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) {
    throw new NotFoundError('Budget not found');
  }

  const nextPeriod = payload.period !== undefined ? payload.period : budget.period;
  const nextIsActive = payload.isActive !== undefined ? payload.isActive : budget.isActive;

  if (nextIsActive && (nextPeriod !== budget.period || !budget.isActive)) {
    const duplicate = await Budget.findOne({
      userId,
      categoryId: budget.categoryId || null,
      period: nextPeriod,
      isActive: true,
    });
    if (duplicate && String(duplicate._id) !== String(budget._id)) {
      throw new ConflictError(
        `An active ${nextPeriod} budget already exists for this scope`,
        ERROR_CODES.DUPLICATE_RESOURCE
      );
    }
  }

  if (payload.name !== undefined) budget.name = payload.name;
  if (payload.period !== undefined) budget.period = payload.period;
  if (payload.limitPaise !== undefined) budget.limitPaise = payload.limitPaise;
  if (payload.alertThresholdPercent !== undefined) {
    budget.alertThresholdPercent = payload.alertThresholdPercent;
  }
  if (payload.isActive !== undefined) budget.isActive = payload.isActive;

  await budget.save();
  return budget.toJSON();
}

export async function deleteBudget(userId, budgetId) {
  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) {
    throw new NotFoundError('Budget not found');
  }

  await Budget.deleteOne({ _id: budget._id, userId });
  return { id: budget._id.toString() };
}

export async function listBudgetsWithProgress(userId, userTimezone = 'Asia/Kolkata', now = new Date()) {
  const uid = toObjectId(userId);
  const budgets = await Budget.find({ userId }).sort({ categoryId: 1, createdAt: -1 });
  const categories = await Category.find({ userId }).select('name slug icon color type');
  const categoryMap = new Map(
    categories.map((c) => [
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

  const periodsNeeded = [...new Set(budgets.map((b) => b.period))];
  const spendingByPeriod = new Map();

  await Promise.all(
    periodsNeeded.map(async (period) => {
      const rangeKey = PERIOD_TO_RANGE_KEY[period] || 'this_month';
      const range = getReportingPeriodRange(rangeKey, { now }, userTimezone);

      const rows = await Expense.aggregate([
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
            totalPaise: { $sum: '$amountPaise' },
          },
        },
      ]);

      const byCat = new Map(rows.map((r) => [String(r._id), r.totalPaise || 0]));
      const overallTotal = rows.reduce((sum, r) => sum + (r.totalPaise || 0), 0);
      spendingByPeriod.set(period, { byCat, overallTotal });
    })
  );

  const enriched = budgets.map((doc) => {
    const b = doc.toJSON();
    const catId = b.categoryId ? String(b.categoryId) : null;
    const periodStats = spendingByPeriod.get(b.period) || { byCat: new Map(), overallTotal: 0 };

    const spentPaise = catId ? periodStats.byCat.get(catId) || 0 : periodStats.overallTotal;
    const remainingPaise = b.limitPaise - spentPaise;
    const utilizationPercent =
      b.limitPaise > 0 ? Math.round((spentPaise * 1000) / b.limitPaise) / 10 : 0;

    let alertState = 'ok';
    let alertMessage = null;
    if (utilizationPercent >= 100) {
      alertState = 'exceeded';
      alertMessage = `${b.name} exceeded (${utilizationPercent}% used)`;
    } else if (utilizationPercent >= b.alertThresholdPercent) {
      alertState = 'warning';
      alertMessage = `${b.name} reached ${utilizationPercent}% of limit`;
    }

    return {
      ...b,
      categoryId: catId,
      category: catId ? categoryMap.get(catId) || null : null,
      spentPaise,
      remainingPaise,
      utilizationPercent,
      alertState,
      alertMessage,
    };
  });

  const alerts = enriched
    .filter((b) => b.isActive && b.alertState !== 'ok')
    .map((b) => ({
      budgetId: b.id,
      name: b.name,
      alertState: b.alertState,
      utilizationPercent: b.utilizationPercent,
      message: b.alertMessage,
    }));

  const monthlyBudgets = enriched.filter((b) => b.isActive && b.period === 'monthly');
  const overallMonthly = monthlyBudgets.find((b) => b.categoryId === null);

  return {
    overview: {
      overallMonthlyLimitPaise: overallMonthly?.limitPaise || 0,
      overallMonthlySpentPaise: overallMonthly?.spentPaise || 0,
      overallMonthlyRemainingPaise: overallMonthly ? overallMonthly.remainingPaise : null,
      activeBudgetCount: enriched.filter((b) => b.isActive).length,
      alertCount: alerts.length,
    },
    alerts,
    budgets: enriched,
  };
}
