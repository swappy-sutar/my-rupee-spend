import { Category } from '../models/Category.js';
import { Income } from '../models/Income.js';
import { BadRequestError } from '../utils/AppError.js';

export async function createIncome(userId, payload) {
  const category = await Category.findOne({
    _id: payload.categoryId,
    userId,
    isArchived: false,
  });
  if (!category) {
    throw new BadRequestError('Selected income category does not exist or is unavailable');
  }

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
