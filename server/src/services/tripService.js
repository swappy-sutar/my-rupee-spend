import { Category } from '../models/Category.js';
import { Expense } from '../models/Expense.js';
import { Trip } from '../models/Trip.js';
import { TripActivity } from '../models/TripActivity.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/AppError.js';
import { getZonedDateParts } from '../utils/dateTz.js';
import { buildPagination, buildPaginationMeta, escapeRegex } from '../utils/queryBuilder.js';

function isUserActiveTripParticipant(trip, userId) {
  const uid = String(userId);
  if (String(trip.ownerId) === uid) return true;
  return Array.isArray(trip.participants)
    ? trip.participants.some((p) => String(p.userId) === uid && p.status === 'active')
    : false;
}

function computeDistanceKm(startOdometer, endOdometer, explicitDistanceKm) {
  if (explicitDistanceKm !== undefined && explicitDistanceKm !== null) {
    return Number(explicitDistanceKm);
  }
  if (
    startOdometer !== undefined &&
    startOdometer !== null &&
    endOdometer !== undefined &&
    endOdometer !== null
  ) {
    return Math.max(0, Number((endOdometer - startOdometer).toFixed(2)));
  }
  return 0;
}

async function assertTripAccess(tripId, userId, { requireOwner = false } = {}) {
  const trip = await Trip.findOne({ _id: tripId, isDeleted: false });
  if (!trip) {
    throw new NotFoundError('Trip not found');
  }

  if (requireOwner) {
    if (String(trip.ownerId) !== String(userId)) {
      throw new ForbiddenError('Only the trip owner can perform this action');
    }
    return trip;
  }

  if (!isUserActiveTripParticipant(trip, userId)) {
    throw new ForbiddenError('You are not authorized to access this trip');
  }

  return trip;
}

function getUserTripsFilter(userId) {
  return {
    isDeleted: false,
    $or: [
      { ownerId: userId },
      { participants: { $elemMatch: { userId, status: 'active' } } },
    ],
  };
}

function getTripExpenseLinkFilter(tripId) {
  return {
    isDeleted: false,
    $or: [{ tripId }, { sharedTripId: tripId }],
  };
}

export async function createTrip(userId, payload) {
  const totalDistanceKm = computeDistanceKm(
    payload.startOdometer,
    payload.endOdometer,
    payload.totalDistanceKm
  );

  const trip = await Trip.create({
    ownerId: userId,
    title: payload.title,
    startLocation: payload.startLocation,
    destination: payload.destination,
    tripType: payload.tripType || 'solo',
    purpose: payload.purpose || 'leisure',
    transportType: payload.transportType || 'car',
    status: payload.status || 'planned',
    startDate: new Date(payload.startDate),
    endDate: new Date(payload.endDate),
    startOdometer: payload.startOdometer ?? null,
    endOdometer: payload.endOdometer ?? null,
    totalDistanceKm,
    description: payload.description ?? '',
    photos: payload.photos ?? [],
    participants: [{ userId, role: 'owner', status: 'active' }],
  });

  return {
    ...trip.toJSON(),
    expenseTotalPaise: 0,
    activityCount: 0,
  };
}

export async function listTrips(userId, query = {}) {
  const { page, limit, skip } = buildPagination(query.page, query.limit);
  const filter = getUserTripsFilter(userId);

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$and = [{ $or: [{ title: safeRegex }, { destination: safeRegex }, { startLocation: safeRegex }] }];
  }

  const [trips, total] = await Promise.all([
    Trip.find(filter).sort({ startDate: -1, _id: -1 }).skip(skip).limit(limit),
    Trip.countDocuments(filter),
  ]);

  const tripIds = trips.map((t) => t._id || t.id);
  const [linkedExpenses, linkedActivities] =
    tripIds.length > 0
      ? await Promise.all([
          Expense.find({
            isDeleted: false,
            $or: [{ tripId: { $in: tripIds } }, { sharedTripId: { $in: tripIds } }],
          }).select('amountPaise tripId sharedTripId'),
          TripActivity.find({ tripId: { $in: tripIds }, isDeleted: false }).select('tripId'),
        ])
      : [[], []];

  const expenseTotalsMap = new Map();
  for (const exp of linkedExpenses) {
    const key = String(exp.tripId || exp.sharedTripId);
    expenseTotalsMap.set(key, (expenseTotalsMap.get(key) || 0) + (exp.amountPaise || 0));
  }

  const activityCountsMap = new Map();
  for (const act of linkedActivities) {
    const key = String(act.tripId);
    activityCountsMap.set(key, (activityCountsMap.get(key) || 0) + 1);
  }

  const enriched = trips.map((tripDoc) => {
    const trip = tripDoc.toJSON();
    return {
      ...trip,
      expenseTotalPaise: expenseTotalsMap.get(trip.id) || 0,
      activityCount: activityCountsMap.get(trip.id) || 0,
    };
  });

  return {
    items: enriched,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getTripById(userId, tripId) {
  const tripDoc = await assertTripAccess(tripId, userId);
  const trip = tripDoc.toJSON();

  const [expList, activityCount] = await Promise.all([
    Expense.find(getTripExpenseLinkFilter(trip.id)).select('amountPaise'),
    TripActivity.countDocuments({ tripId: trip.id, isDeleted: false }),
  ]);

  return {
    ...trip,
    expenseTotalPaise: expList.reduce((sum, e) => sum + (e.amountPaise || 0), 0),
    activityCount,
  };
}

export async function updateTrip(userId, tripId, payload) {
  const trip = await assertTripAccess(tripId, userId, { requireOwner: true });

  const nextStart = payload.startDate ? new Date(payload.startDate) : trip.startDate;
  const nextEnd = payload.endDate ? new Date(payload.endDate) : trip.endDate;
  if (nextEnd < nextStart) {
    throw new BadRequestError('End date cannot be before start date');
  }

  const nextStartOdo =
    payload.startOdometer !== undefined ? payload.startOdometer : trip.startOdometer;
  const nextEndOdo = payload.endOdometer !== undefined ? payload.endOdometer : trip.endOdometer;
  if (
    nextStartOdo !== null &&
    nextStartOdo !== undefined &&
    nextEndOdo !== null &&
    nextEndOdo !== undefined &&
    nextEndOdo < nextStartOdo
  ) {
    throw new BadRequestError('Ending odometer cannot be less than starting odometer');
  }

  if (payload.title !== undefined) trip.title = payload.title;
  if (payload.startLocation !== undefined) trip.startLocation = payload.startLocation;
  if (payload.destination !== undefined) trip.destination = payload.destination;
  if (payload.purpose !== undefined) trip.purpose = payload.purpose;
  if (payload.transportType !== undefined) trip.transportType = payload.transportType;
  if (payload.status !== undefined) trip.status = payload.status;
  if (payload.description !== undefined) trip.description = payload.description;
  if (payload.photos !== undefined) trip.photos = payload.photos;

  trip.startDate = nextStart;
  trip.endDate = nextEnd;
  trip.startOdometer = nextStartOdo;
  trip.endOdometer = nextEndOdo;

  if (payload.totalDistanceKm !== undefined) {
    trip.totalDistanceKm = payload.totalDistanceKm ?? 0;
  } else if (payload.startOdometer !== undefined || payload.endOdometer !== undefined) {
    trip.totalDistanceKm = computeDistanceKm(nextStartOdo, nextEndOdo, null);
  }

  await trip.save();
  return getTripById(userId, trip._id.toString());
}

export async function deleteTrip(userId, tripId) {
  const trip = await assertTripAccess(tripId, userId, { requireOwner: true });

  trip.isDeleted = true;
  await trip.save();

  // Soft-delete trip activities, but NEVER delete original financial Expense transactions
  await Promise.all([
    TripActivity.updateMany({ tripId: trip._id, isDeleted: false }, { $set: { isDeleted: true } }),
    Expense.updateMany({ tripId: trip._id, isDeleted: false }, { $set: { tripId: null } }),
    Expense.updateMany(
      { sharedTripId: trip._id, isDeleted: false },
      { $set: { sharedTripId: null } }
    ),
  ]);

  return { id: trip._id.toString() };
}

export async function getTravelHistoryStats(userId, userTimezone = 'Asia/Kolkata') {
  const trips = await Trip.find(getUserTripsFilter(userId)).sort({ endDate: -1 });
  const tripIds = trips.map((t) => t._id || t.id);

  const tripExpenses =
    tripIds.length > 0
      ? await Expense.find({
          isDeleted: false,
          $or: [{ tripId: { $in: tripIds } }, { sharedTripId: { $in: tripIds } }],
        }).select('amountPaise expenseDate tripId sharedTripId')
      : [];

  const totalTrips = trips.length;
  const lastTripDate = trips[0]?.endDate || trips[0]?.startDate || null;
  const totalDistanceKm = Number(
    trips.reduce((sum, t) => sum + (Number(t.totalDistanceKm) || 0), 0).toFixed(2)
  );
  const totalTravelSpendingPaise = tripExpenses.reduce(
    (sum, e) => sum + (e.amountPaise || 0),
    0
  );

  // Most visited destinations
  const destinationCounts = new Map();
  for (const t of trips) {
    const label = String(t.destination || '').trim();
    if (!label) continue;
    const key = label.toLowerCase();
    const existing = destinationCounts.get(key) || { destination: label, visitCount: 0 };
    existing.visitCount += 1;
    destinationCounts.set(key, existing);
  }
  const topDestinations = [...destinationCounts.values()]
    .sort((a, b) => b.visitCount - a.visitCount || a.destination.localeCompare(b.destination))
    .slice(0, 5);

  // Monthly travel statistics
  const monthlyMap = new Map();
  for (const t of trips) {
    const parts = getZonedDateParts(new Date(t.startDate), userTimezone);
    const ym = `${parts.year}-${String(parts.month).padStart(2, '0')}`;
    const entry = monthlyMap.get(ym) || {
      monthYm: ym,
      tripsCount: 0,
      distanceKm: 0,
      spendingPaise: 0,
    };
    entry.tripsCount += 1;
    entry.distanceKm = Number((entry.distanceKm + (Number(t.totalDistanceKm) || 0)).toFixed(2));
    monthlyMap.set(ym, entry);
  }

  for (const e of tripExpenses) {
    const parts = getZonedDateParts(new Date(e.expenseDate), userTimezone);
    const ym = `${parts.year}-${String(parts.month).padStart(2, '0')}`;
    const entry = monthlyMap.get(ym) || {
      monthYm: ym,
      tripsCount: 0,
      distanceKm: 0,
      spendingPaise: 0,
    };
    entry.spendingPaise += e.amountPaise || 0;
    monthlyMap.set(ym, entry);
  }

  const monthlyStats = [...monthlyMap.values()].sort((a, b) => a.monthYm.localeCompare(b.monthYm));

  return {
    totalTrips,
    lastTripDate,
    totalDistanceKm,
    totalTravelSpendingPaise,
    topDestinations,
    monthlyStats,
  };
}

// --- Trip Activities ---

export async function listTripActivities(userId, tripId) {
  await assertTripAccess(tripId, userId);

  const activities = await TripActivity.find({ tripId, isDeleted: false })
    .sort({ activityAt: 1, _id: 1 })
    .populate('expenseId', 'title amountPaise paymentMethod expenseDate');

  return activities.map((a) => {
    const obj = typeof a.toJSON === 'function' ? a.toJSON() : { ...a };
    if (obj.expenseId && typeof obj.expenseId === 'object' && obj.expenseId.title) {
      obj.expense = {
        id: obj.expenseId.id || obj.expenseId._id?.toString(),
        title: obj.expenseId.title,
        amountPaise: obj.expenseId.amountPaise,
        paymentMethod: obj.expenseId.paymentMethod,
      };
      obj.expenseId = obj.expense.id;
    }
    return obj;
  });
}

export async function createTripActivity(userId, tripId, payload) {
  await assertTripAccess(tripId, userId);

  if (payload.expenseId) {
    const exp = await Expense.findOne({
      _id: payload.expenseId,
      createdBy: userId,
      isDeleted: false,
    });
    if (!exp) {
      throw new BadRequestError('Referenced expense does not exist or is not owned by you');
    }
  }

  const activity = await TripActivity.create({
    tripId,
    createdBy: userId,
    activityType: payload.activityType || 'visited_place',
    name: payload.name,
    location: payload.location ?? '',
    activityAt: new Date(payload.activityAt),
    notes: payload.notes ?? '',
    expenseId: payload.expenseId ?? null,
    photoUrl: payload.photoUrl ?? null,
  });

  return activity.toJSON();
}

export async function updateTripActivity(userId, tripId, activityId, payload) {
  const trip = await assertTripAccess(tripId, userId);
  const activity = await TripActivity.findOne({ _id: activityId, tripId, isDeleted: false });
  if (!activity) {
    throw new NotFoundError('Trip activity not found');
  }

  if (
    String(activity.createdBy) !== String(userId) &&
    String(trip.ownerId) !== String(userId)
  ) {
    throw new ForbiddenError('You are not authorized to modify this activity');
  }

  if (payload.expenseId !== undefined && payload.expenseId !== null) {
    const exp = await Expense.findOne({
      _id: payload.expenseId,
      createdBy: userId,
      isDeleted: false,
    });
    if (!exp) {
      throw new BadRequestError('Referenced expense does not exist or is not owned by you');
    }
  }

  if (payload.activityType !== undefined) activity.activityType = payload.activityType;
  if (payload.name !== undefined) activity.name = payload.name;
  if (payload.location !== undefined) activity.location = payload.location;
  if (payload.activityAt !== undefined) activity.activityAt = new Date(payload.activityAt);
  if (payload.notes !== undefined) activity.notes = payload.notes;
  if (payload.expenseId !== undefined) activity.expenseId = payload.expenseId;
  if (payload.photoUrl !== undefined) activity.photoUrl = payload.photoUrl;

  await activity.save();
  return activity.toJSON();
}

export async function deleteTripActivity(userId, tripId, activityId) {
  const trip = await assertTripAccess(tripId, userId);
  const activity = await TripActivity.findOne({ _id: activityId, tripId, isDeleted: false });
  if (!activity) {
    throw new NotFoundError('Trip activity not found');
  }

  if (
    String(activity.createdBy) !== String(userId) &&
    String(trip.ownerId) !== String(userId)
  ) {
    throw new ForbiddenError('You are not authorized to delete this activity');
  }

  activity.isDeleted = true;
  await activity.save();
  return { id: activity._id.toString() };
}

// --- Trip Expenses & Breakdown ---

export async function listTripExpenses(userId, tripId) {
  await assertTripAccess(tripId, userId);

  const expenses = await Expense.find(getTripExpenseLinkFilter(tripId))
    .sort({ expenseDate: -1 })
    .populate('categoryId', 'name slug icon color type');

  const items = expenses.map((doc) => {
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

  const totalAmountPaise = items.reduce((sum, e) => sum + (e.amountPaise || 0), 0);
  const breakdownMap = new Map();

  for (const item of items) {
    const cat = item.category || { id: item.categoryId, name: 'Other', icon: 'tag', color: '#64748B' };
    const existing = breakdownMap.get(cat.id) || {
      id: cat.id,
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      totalAmountPaise: 0,
      count: 0,
    };
    existing.totalAmountPaise += item.amountPaise || 0;
    existing.count += 1;
    breakdownMap.set(cat.id, existing);
  }

  const breakdown = [...breakdownMap.values()]
    .map((b) => ({
      ...b,
      percentage:
        totalAmountPaise > 0 ? Math.round((b.totalAmountPaise * 1000) / totalAmountPaise) / 10 : 0,
    }))
    .sort((a, b) => b.totalAmountPaise - a.totalAmountPaise);

  return {
    totalAmountPaise,
    expenses: items,
    breakdown,
  };
}

export async function createTripExpense(userId, tripId, payload) {
  const trip = await assertTripAccess(tripId, userId);

  const category = await Category.findOne({
    _id: payload.categoryId,
    userId,
    isArchived: false,
  });
  if (!category) {
    throw new BadRequestError('Selected category does not exist or is unavailable');
  }

  const expense = await Expense.create({
    title: payload.title,
    amountPaise: payload.amountPaise,
    categoryId: payload.categoryId,
    description: payload.description ?? '',
    expenseDate: payload.expenseDate ? new Date(payload.expenseDate) : new Date(),
    paymentMethod: payload.paymentMethod,
    notes: payload.notes ?? '',
    tripId: trip.tripType === 'shared' ? null : trip._id,
    sharedTripId: trip.tripType === 'shared' ? trip._id : null,
    createdBy: userId,
  });

  return expense.toJSON();
}

export async function linkExpenseToTrip(userId, tripId, expenseId) {
  const trip = await assertTripAccess(tripId, userId);

  const expense = await Expense.findOne({
    _id: expenseId,
    createdBy: userId,
    isDeleted: false,
  });
  if (!expense) {
    throw new NotFoundError('Expense not found or not owned by you');
  }

  if (trip.tripType === 'shared') {
    expense.sharedTripId = trip._id;
    expense.tripId = null;
  } else {
    expense.tripId = trip._id;
    expense.sharedTripId = null;
  }

  await expense.save();
  return expense.toJSON();
}

export async function unlinkExpenseFromTrip(userId, tripId, expenseId) {
  const trip = await assertTripAccess(tripId, userId);
  const expense = await Expense.findOne({ _id: expenseId, isDeleted: false });
  if (!expense) {
    throw new NotFoundError('Expense not found');
  }

  if (
    String(expense.createdBy) !== String(userId) &&
    String(trip.ownerId) !== String(userId)
  ) {
    throw new ForbiddenError('You are not authorized to unlink this expense');
  }

  if (String(expense.tripId) === String(tripId)) {
    expense.tripId = null;
  }
  if (String(expense.sharedTripId) === String(tripId)) {
    expense.sharedTripId = null;
  }

  await expense.save();
  return expense.toJSON();
}
