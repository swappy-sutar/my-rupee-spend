import { processDueRecurringExpenses } from '../jobs/recurringExpenseJob.js';
import { Category } from '../models/Category.js';
import { RecurringExpense } from '../models/RecurringExpense.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

export async function listRecurringExpenses(userId) {
  const rules = await RecurringExpense.find({ userId, isDeleted: false })
    .sort({ nextRunAt: 1, createdAt: -1 })
    .populate('categoryId', 'name slug icon color type');

  return rules.map((doc) => {
    const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
    if (obj.categoryId && typeof obj.categoryId === 'object' && obj.categoryId.name) {
      obj.category = {
        id: obj.categoryId.id || obj.categoryId._id?.toString(),
        name: obj.categoryId.name,
        slug: obj.categoryId.slug,
        icon: obj.categoryId.icon,
        color: obj.categoryId.color,
      };
      obj.categoryId = obj.category.id;
    }
    return obj;
  });
}

export async function createRecurringExpense(userId, payload) {
  const category = await Category.findOne({
    _id: payload.categoryId,
    userId,
    type: 'expense',
    isArchived: false,
  });
  if (!category) {
    throw new BadRequestError('Selected category does not exist or is unavailable');
  }

  const startDate = new Date(payload.startDate);
  const rule = await RecurringExpense.create({
    userId,
    title: payload.title,
    amountPaise: payload.amountPaise,
    categoryId: payload.categoryId,
    paymentMethod: payload.paymentMethod || 'upi',
    description: payload.description ?? '',
    notes: payload.notes ?? '',
    frequency: payload.frequency,
    startDate,
    endDate: payload.endDate ? new Date(payload.endDate) : null,
    nextRunAt: startDate,
    isActive: true,
  });

  return rule.toJSON();
}

export async function updateRecurringExpense(userId, id, payload) {
  const rule = await RecurringExpense.findOne({ _id: id, userId, isDeleted: false });
  if (!rule) {
    throw new NotFoundError('Recurring expense not found');
  }

  if (payload.categoryId !== undefined) {
    const category = await Category.findOne({
      _id: payload.categoryId,
      userId,
      type: 'expense',
      isArchived: false,
    });
    if (!category) {
      throw new BadRequestError('Selected category does not exist or is unavailable');
    }
    rule.categoryId = payload.categoryId;
  }

  if (payload.endDate !== undefined && payload.endDate !== null) {
    const nextEndDate = new Date(payload.endDate);
    if (nextEndDate < rule.startDate) {
      throw new BadRequestError('End date cannot be before start date');
    }
  }

  if (payload.title !== undefined) rule.title = payload.title;
  if (payload.amountPaise !== undefined) rule.amountPaise = payload.amountPaise;
  if (payload.paymentMethod !== undefined) rule.paymentMethod = payload.paymentMethod;
  if (payload.description !== undefined) rule.description = payload.description;
  if (payload.notes !== undefined) rule.notes = payload.notes;
  if (payload.frequency !== undefined) rule.frequency = payload.frequency;
  if (payload.endDate !== undefined) {
    rule.endDate = payload.endDate ? new Date(payload.endDate) : null;
  }
  if (payload.isActive !== undefined) rule.isActive = payload.isActive;

  await rule.save();
  return rule.toJSON();
}

export async function deleteRecurringExpense(userId, id) {
  const rule = await RecurringExpense.findOne({ _id: id, userId, isDeleted: false });
  if (!rule) {
    throw new NotFoundError('Recurring expense not found');
  }

  rule.isDeleted = true;
  rule.isActive = false;
  await rule.save();
  return { id: rule._id.toString() };
}

export async function runUserRecurringExpenses(userId, asOfDate = new Date()) {
  return processDueRecurringExpenses({ asOfDate, userId });
}
