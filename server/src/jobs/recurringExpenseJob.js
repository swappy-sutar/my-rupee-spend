import { Expense } from '../models/Expense.js';
import { RecurringExpense } from '../models/RecurringExpense.js';
import { User } from '../models/User.js';
import { buildOccurrenceKey, getNextOccurrenceDate } from '../utils/recurringDates.js';

const MAX_CATCHUP_OCCURRENCES = 31;
let schedulerTimer = null;

export async function processDueRecurringExpenses({ asOfDate = new Date(), userId = null } = {}) {
  const query = {
    isActive: true,
    isDeleted: false,
    nextRunAt: { $lte: asOfDate },
  };
  if (userId) {
    query.userId = userId;
  }

  const dueRules = await RecurringExpense.find(query);
  let createdCount = 0;
  let skippedDuplicateCount = 0;

  for (const rule of dueRules) {
    const owner = await User.findById(rule.userId).select('timezone');
    const timeZone = owner?.timezone || 'Asia/Kolkata';

    let iterations = 0;
    while (
      rule.isActive &&
      rule.nextRunAt <= asOfDate &&
      (!rule.endDate || rule.nextRunAt <= rule.endDate) &&
      iterations < MAX_CATCHUP_OCCURRENCES
    ) {
      iterations += 1;
      const currentRunAt = new Date(rule.nextRunAt);
      const occurrenceKey = buildOccurrenceKey(rule._id, currentRunAt, timeZone);

      const existing = await Expense.findOne({
        createdBy: rule.userId,
        occurrenceKey,
      });

      if (existing) {
        skippedDuplicateCount += 1;
      } else {
        try {
          await Expense.create({
            title: rule.title,
            amountPaise: rule.amountPaise,
            categoryId: rule.categoryId,
            description: rule.description || `Recurring (${rule.frequency})`,
            expenseDate: currentRunAt,
            paymentMethod: rule.paymentMethod,
            notes: rule.notes || '',
            recurringExpenseId: rule._id,
            occurrenceKey,
            createdBy: rule.userId,
          });
          createdCount += 1;
        } catch (err) {
          if (err?.code === 11000) {
            skippedDuplicateCount += 1;
          } else {
            throw err;
          }
        }
      }

      rule.lastRunAt = currentRunAt;
      const nextDate = getNextOccurrenceDate(currentRunAt, rule.frequency, timeZone);
      rule.nextRunAt = nextDate;

      if (rule.endDate && nextDate > rule.endDate) {
        rule.isActive = false;
      }
    }

    await rule.save();
  }

  return {
    processedRules: dueRules.length,
    createdCount,
    skippedDuplicateCount,
  };
}

export function startRecurringExpenseScheduler(intervalMs = 15 * 60 * 1000) {
  if (schedulerTimer) return;

  const startupTimeout = setTimeout(() => {
    processDueRecurringExpenses().catch((err) => {
      console.error('[JOB] Recurring expense initial run failed:', err.message);
    });
  }, 5000);
  startupTimeout.unref();

  schedulerTimer = setInterval(() => {
    processDueRecurringExpenses().catch((err) => {
      console.error('[JOB] Recurring expense scheduled run failed:', err.message);
    });
  }, intervalMs);
  schedulerTimer.unref();
}

export function stopRecurringExpenseScheduler() {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}
