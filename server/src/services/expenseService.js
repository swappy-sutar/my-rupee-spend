import mongoose from 'mongoose';
import { EXPENSE_SORT_FIELDS } from '../constants/expenseConstants.js';
import { Category } from '../models/Category.js';
import { Expense } from '../models/Expense.js';
import { Trip } from '../models/Trip.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/AppError.js';
import { parseDateBoundaryToUtc } from '../utils/dateTz.js';
import {
  buildPagination,
  buildPaginationMeta,
  buildSortObject,
  escapeRegex,
} from '../utils/queryBuilder.js';

function isUserActiveTripParticipant(trip, userId) {
  const uid = String(userId);
  if (String(trip.ownerId) === uid) {
    return true;
  }
  return Array.isArray(trip.participants)
    ? trip.participants.some((p) => String(p.userId) === uid && p.status === 'active')
    : false;
}

async function verifyCategoryOwnership(userId, categoryId) {
  const category = await Category.findOne({
    _id: categoryId,
    userId,
    type: 'expense',
    isArchived: false,
  });
  if (!category) {
    throw new BadRequestError('Selected category does not exist or is unavailable');
  }
  return category;
}

async function verifyTripAuthorization(userId, tripId, { requireShared = false } = {}) {
  const trip = await Trip.findOne({ _id: tripId, isDeleted: false });
  if (!trip) {
    throw new NotFoundError('Referenced trip not found');
  }

  if (!isUserActiveTripParticipant(trip, userId)) {
    throw new ForbiddenError('You are not authorized to access this trip');
  }

  if (requireShared && trip.tripType !== 'shared') {
    throw new BadRequestError('Referenced trip is not configured as a shared trip');
  }

  return trip;
}

async function getAuthorizedSharedTripIds(userId) {
  const trips = await Trip.find({
    isDeleted: false,
    tripType: 'shared',
    $or: [
      { ownerId: userId },
      { participants: { $elemMatch: { userId, status: 'active' } } },
    ],
  }).select('_id');

  return trips.map((t) => t._id);
}

async function assertExpenseAccess(expense, userId, action = 'view') {
  const uid = String(userId);

  if (!expense.sharedTripId) {
    if (String(expense.createdBy) !== uid) {
      throw new ForbiddenError('You are not authorized to access this private expense');
    }
    return null;
  }

  const trip = await verifyTripAuthorization(userId, expense.sharedTripId, {
    requireShared: true,
  });

  if (action === 'delete') {
    const isCreator = String(expense.createdBy) === uid;
    const isTripOwner = String(trip.ownerId) === uid;
    if (!isCreator && !isTripOwner) {
      throw new ForbiddenError('Only the expense creator or trip owner can delete this expense');
    }
  }

  return trip;
}

function formatExpenseDto(expenseDoc) {
  const obj = typeof expenseDoc.toJSON === 'function' ? expenseDoc.toJSON() : { ...expenseDoc };

  if (obj.categoryId && typeof obj.categoryId === 'object' && obj.categoryId.name) {
    obj.category = {
      id: obj.categoryId.id || obj.categoryId._id?.toString(),
      name: obj.categoryId.name,
      slug: obj.categoryId.slug,
      icon: obj.categoryId.icon,
      color: obj.categoryId.color,
      type: obj.categoryId.type,
    };
    obj.categoryId = obj.category.id;
  }

  if (obj.createdBy && typeof obj.createdBy === 'object' && obj.createdBy.email) {
    obj.creator = {
      id: obj.createdBy.id || obj.createdBy._id?.toString(),
      name: obj.createdBy.name,
      email: obj.createdBy.email,
    };
    obj.createdBy = obj.creator.id;
  }

  return obj;
}

export async function createExpense(userId, payload) {
  await verifyCategoryOwnership(userId, payload.categoryId);

  if (payload.tripId) {
    await verifyTripAuthorization(userId, payload.tripId, { requireShared: false });
  }
  if (payload.sharedTripId) {
    await verifyTripAuthorization(userId, payload.sharedTripId, { requireShared: true });
  }

  const expense = await Expense.create({
    title: payload.title,
    amountPaise: payload.amountPaise,
    categoryId: payload.categoryId,
    description: payload.description ?? '',
    expenseDate: payload.expenseDate ? new Date(payload.expenseDate) : new Date(),
    paymentMethod: payload.paymentMethod,
    notes: payload.notes ?? '',
    tripId: payload.tripId ?? null,
    sharedTripId: payload.sharedTripId ?? null,
    createdBy: userId,
  });

  const populated = await Expense.findById(expense._id)
    .populate('categoryId', 'name slug icon color type')
    .populate('createdBy', 'name email');

  return formatExpenseDto(populated);
}

export async function listExpenses(userId, query, userTimezone = 'Asia/Kolkata') {
  const toObjectId = (id) =>
    mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id;

  const { page, limit, skip } = buildPagination(query.page, query.limit);
  const sort = buildSortObject(query.sortBy, query.sortOrder, EXPENSE_SORT_FIELDS, 'expenseDate');

  const filter = { isDeleted: false };

  if (query.sharedTripId) {
    await verifyTripAuthorization(userId, query.sharedTripId, { requireShared: true });
    filter.sharedTripId = toObjectId(query.sharedTripId);
  } else {
    const authorizedSharedTripIds = (await getAuthorizedSharedTripIds(userId)).map(toObjectId);
    const scopeOr = [{ createdBy: toObjectId(userId), sharedTripId: null }];
    if (authorizedSharedTripIds.length > 0) {
      scopeOr.push({ sharedTripId: { $in: authorizedSharedTripIds } });
    }
    filter.$or = scopeOr;
  }

  if (query.categoryId) {
    filter.categoryId = toObjectId(query.categoryId);
  }

  if (query.paymentMethod) {
    filter.paymentMethod = query.paymentMethod;
  }

  if (query.tripId) {
    filter.tripId = toObjectId(query.tripId);
  }

  if (query.startDate || query.endDate) {
    filter.expenseDate = {};
    if (query.startDate) {
      filter.expenseDate.$gte = parseDateBoundaryToUtc(query.startDate, 'start', userTimezone);
    }
    if (query.endDate) {
      filter.expenseDate.$lte = parseDateBoundaryToUtc(query.endDate, 'end', userTimezone);
    }
  }

  if (query.minAmountPaise !== undefined || query.maxAmountPaise !== undefined) {
    filter.amountPaise = {};
    if (query.minAmountPaise !== undefined) {
      filter.amountPaise.$gte = query.minAmountPaise;
    }
    if (query.maxAmountPaise !== undefined) {
      filter.amountPaise.$lte = query.maxAmountPaise;
    }
  }

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$and = [
      {
        $or: [{ title: safeRegex }, { description: safeRegex }, { notes: safeRegex }],
      },
    ];
  }

  const [expenses, total, totalAgg] = await Promise.all([
    Expense.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('categoryId', 'name slug icon color type')
      .populate('createdBy', 'name email'),
    Expense.countDocuments(filter),
    Expense.aggregate([
      { $match: filter },
      { $group: { _id: null, totalAmountPaise: { $sum: '$amountPaise' } } },
    ]),
  ]);

  const meta = buildPaginationMeta({ page, limit, total });
  meta.filteredTotalPaise = totalAgg[0]?.totalAmountPaise || 0;

  return {
    items: expenses.map(formatExpenseDto),
    meta,
  };
}

export async function getExpenseById(userId, expenseId) {
  const expense = await Expense.findOne({ _id: expenseId, isDeleted: false });
  if (!expense) {
    throw new NotFoundError('Expense not found');
  }

  await assertExpenseAccess(expense, userId, 'view');

  const populated = await Expense.findById(expense._id)
    .populate('categoryId', 'name slug icon color type')
    .populate('createdBy', 'name email');

  return formatExpenseDto(populated);
}

export async function updateExpense(userId, expenseId, payload) {
  const expense = await Expense.findOne({ _id: expenseId, isDeleted: false });
  if (!expense) {
    throw new NotFoundError('Expense not found');
  }

  await assertExpenseAccess(expense, userId, 'edit');

  const nextTripId = payload.tripId !== undefined ? payload.tripId : expense.tripId;
  const nextSharedTripId =
    payload.sharedTripId !== undefined ? payload.sharedTripId : expense.sharedTripId;

  if (nextTripId && nextSharedTripId) {
    throw new BadRequestError('An expense cannot reference both tripId and sharedTripId');
  }

  if (payload.categoryId !== undefined) {
    await verifyCategoryOwnership(userId, payload.categoryId);
    expense.categoryId = payload.categoryId;
  }

  if (payload.tripId !== undefined) {
    if (payload.tripId) {
      await verifyTripAuthorization(userId, payload.tripId, { requireShared: false });
    }
    expense.tripId = payload.tripId;
  }

  if (payload.sharedTripId !== undefined) {
    if (payload.sharedTripId) {
      await verifyTripAuthorization(userId, payload.sharedTripId, { requireShared: true });
    }
    expense.sharedTripId = payload.sharedTripId;
  }

  if (payload.title !== undefined) expense.title = payload.title;
  if (payload.amountPaise !== undefined) expense.amountPaise = payload.amountPaise;
  if (payload.description !== undefined) expense.description = payload.description;
  if (payload.expenseDate !== undefined) expense.expenseDate = new Date(payload.expenseDate);
  if (payload.paymentMethod !== undefined) expense.paymentMethod = payload.paymentMethod;
  if (payload.notes !== undefined) expense.notes = payload.notes;

  await expense.save();

  const populated = await Expense.findById(expense._id)
    .populate('categoryId', 'name slug icon color type')
    .populate('createdBy', 'name email');

  return formatExpenseDto(populated);
}

export async function deleteExpense(userId, expenseId) {
  const expense = await Expense.findOne({ _id: expenseId, isDeleted: false });
  if (!expense) {
    throw new NotFoundError('Expense not found');
  }

  await assertExpenseAccess(expense, userId, 'delete');

  expense.isDeleted = true;
  await expense.save();

  return { id: expense._id.toString() };
}
