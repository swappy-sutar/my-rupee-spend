import { Category } from '../models/Category.js';
import { Income } from '../models/Income.js';
import { BadRequestError, NotFoundError } from '../utils/AppError.js';

async function assertUserCategory(userId, categoryId) {
  const category = await Category.findOne({
    _id: categoryId,
    userId,
    isArchived: false,
  });
  if (!category) {
    throw new BadRequestError('Selected income category does not exist or is unavailable');
  }
  return category;
}

export async function createIncome(userId, payload) {
  await assertUserCategory(userId, payload.categoryId);

  const income = await Income.create({
    title: payload.title,
    amountPaise: payload.amountPaise,
    categoryId: payload.categoryId,
    incomeDate: payload.incomeDate ? new Date(payload.incomeDate) : new Date(),
    paymentMethod: payload.paymentMethod,
    notes: payload.notes ?? '',
    createdBy: userId,
  });

  return income.toJSON();
}

export async function listIncomes(userId) {
  const incomes = await Income.find({ createdBy: userId, isDeleted: false })
    .sort({ incomeDate: -1 })
    .limit(50)
    .populate('categoryId', 'name slug icon color type');
  return incomes.map((i) => i.toJSON());
}

export async function updateIncome(userId, incomeId, payload) {
  const income = await Income.findOne({
    _id: incomeId,
    createdBy: userId,
    isDeleted: false,
  });
  if (!income) {
    throw new NotFoundError('Income record not found');
  }

  if (payload.categoryId !== undefined) {
    await assertUserCategory(userId, payload.categoryId);
    income.categoryId = payload.categoryId;
  }
  if (payload.title !== undefined) income.title = payload.title;
  if (payload.amountPaise !== undefined) income.amountPaise = payload.amountPaise;
  if (payload.incomeDate !== undefined) income.incomeDate = new Date(payload.incomeDate);
  if (payload.paymentMethod !== undefined) income.paymentMethod = payload.paymentMethod;
  if (payload.notes !== undefined) income.notes = payload.notes;

  await income.save();
  return income.toJSON();
}

export async function deleteIncome(userId, incomeId) {
  const income = await Income.findOneAndUpdate(
    { _id: incomeId, createdBy: userId, isDeleted: false },
    { $set: { isDeleted: true } },
    { new: true }
  );
  if (!income) {
    throw new NotFoundError('Income record not found');
  }
  return income.toJSON();
}
