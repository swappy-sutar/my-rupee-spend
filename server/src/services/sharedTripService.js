import crypto from 'node:crypto';
import { ERROR_CODES } from '../constants/httpStatus.js';
import { AuditLog } from '../models/AuditLog.js';
import { Settlement } from '../models/Settlement.js';
import { SharedExpense } from '../models/SharedExpense.js';
import { SharedTrip } from '../models/SharedTrip.js';
import { TripMember } from '../models/TripMember.js';
import { User } from '../models/User.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/AppError.js';
import { runInTransaction } from '../utils/dbTransaction.js';
import {
  computeSharedTripBalances,
  computeSplits,
  normalizeContributions,
} from '../utils/splitCalculator.js';
import { hashToken } from '../utils/token.js';

async function recordAuditLog(
  { sharedTripId, entityType, entityId, actorId, action, summary, metadata = {} },
  session = null
) {
  const payload = { sharedTripId, entityType, entityId, actorId, action, summary, metadata };
  if (session) {
    await AuditLog.create([payload], { session });
  } else {
    await AuditLog.create(payload);
  }
}

async function getTripAndAssertMember(tripId, userId, { requireOwner = false } = {}) {
  const trip = await SharedTrip.findOne({ _id: tripId, isDeleted: false });
  if (!trip) {
    throw new NotFoundError('Shared trip not found');
  }

  const membership = await TripMember.findOne({
    sharedTripId: trip._id,
    userId,
    status: 'active',
  });

  if (!membership) {
    throw new ForbiddenError('Only active shared trip members can access this trip');
  }

  if (requireOwner && String(trip.createdBy) !== String(userId)) {
    throw new ForbiddenError('Only the shared trip owner can perform this action');
  }

  return { trip, membership };
}

async function getActiveMembersWithUsers(tripId) {
  const members = await TripMember.find({
    sharedTripId: tripId,
    status: 'active',
  }).populate('userId', 'name email');

  return members.map((m) => {
    const obj = typeof m.toJSON === 'function' ? m.toJSON() : { ...m };
    const userObj = obj.userId && typeof obj.userId === 'object' ? obj.userId : null;
    return {
      id: obj.id || obj._id?.toString(),
      userId: userObj ? userObj.id || userObj._id?.toString() : String(obj.userId),
      name: userObj?.name || obj.invitedEmail,
      email: userObj?.email || obj.invitedEmail,
      role: obj.role,
      status: obj.status,
    };
  });
}

function formatSharedExpenseDto(doc, userMap) {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  const enrichUser = (uid) => {
    const u = userMap.get(String(uid));
    return u ? { id: u.userId, name: u.name, email: u.email } : { id: String(uid), name: 'Member' };
  };

  obj.paidByUser = enrichUser(obj.paidBy);
  obj.createdByUser = enrichUser(obj.createdBy);
  obj.contributions = (obj.contributions || []).map((c) => ({
    ...c,
    userId: String(c.userId),
    user: enrichUser(c.userId),
  }));
  obj.splits = (obj.splits || []).map((s) => ({
    ...s,
    userId: String(s.userId),
    user: enrichUser(s.userId),
  }));
  return obj;
}

export async function listUserSharedTrips(userId) {
  const memberships = await TripMember.find({
    userId,
    status: { $in: ['active', 'pending'] },
  });

  const tripIds = memberships.map((m) => m.sharedTripId);
  if (tripIds.length === 0) {
    return { activeTrips: [], pendingInvitations: [] };
  }

  const trips = await SharedTrip.find({ _id: { $in: tripIds }, isDeleted: false }).sort({
    startDate: -1,
  });
  const tripMap = new Map(trips.map((t) => [t._id.toString(), t.toJSON()]));

  const activeTripIds = memberships
    .filter((m) => m.status === 'active' && tripMap.has(String(m.sharedTripId)))
    .map((m) => m.sharedTripId);

  const [allMembers, allExpenses, allSettlements] =
    activeTripIds.length > 0
      ? await Promise.all([
          TripMember.find({ sharedTripId: { $in: activeTripIds }, status: 'active' }).populate(
            'userId',
            'name email'
          ),
          SharedExpense.find({ sharedTripId: { $in: activeTripIds }, isDeleted: false }),
          Settlement.find({ sharedTripId: { $in: activeTripIds }, isDeleted: false }),
        ])
      : [[], [], []];

  const membersByTrip = new Map();
  for (const m of allMembers) {
    const obj = typeof m.toJSON === 'function' ? m.toJSON() : { ...m };
    const userObj = obj.userId && typeof obj.userId === 'object' ? obj.userId : null;
    const tid = String(obj.sharedTripId);
    const list = membersByTrip.get(tid) || [];
    list.push({
      id: obj.id || obj._id?.toString(),
      userId: userObj ? userObj.id || userObj._id?.toString() : String(obj.userId),
      name: userObj?.name || obj.invitedEmail,
      email: userObj?.email || obj.invitedEmail,
      role: obj.role,
      status: obj.status,
    });
    membersByTrip.set(tid, list);
  }

  const expensesByTrip = new Map();
  for (const e of allExpenses) {
    const tid = String(e.sharedTripId);
    const list = expensesByTrip.get(tid) || [];
    list.push(e);
    expensesByTrip.set(tid, list);
  }

  const settlementsByTrip = new Map();
  for (const s of allSettlements) {
    const tid = String(s.sharedTripId);
    const list = settlementsByTrip.get(tid) || [];
    list.push(s);
    settlementsByTrip.set(tid, list);
  }

  const activeTrips = [];
  const pendingInvitations = [];

  for (const m of memberships) {
    const trip = tripMap.get(String(m.sharedTripId));
    if (!trip) continue;

    if (m.status === 'active') {
      const members = membersByTrip.get(trip.id) || [];
      const expenses = expensesByTrip.get(trip.id) || [];
      const settlements = settlementsByTrip.get(trip.id) || [];
      const summary = computeSharedTripBalances({ members, expenses, settlements });
      activeTrips.push({
        ...trip,
        role: m.role,
        memberCount: members.length,
        totalTripExpensesPaise: summary.totalTripExpensesPaise,
        remainingSettlementPaise: summary.remainingSettlementPaise,
      });
    } else if (m.status === 'pending') {
      pendingInvitations.push({
        ...trip,
        membershipId: m._id ? m._id.toString() : m.id,
        invitedBy: String(m.invitedBy),
      });
    }
  }

  return { activeTrips, pendingInvitations };
}

export async function createSharedTrip(userId, userEmail, payload) {
  return runInTransaction(async (session) => {
    const [trip] = await (session
      ? SharedTrip.create(
          [
            {
              title: payload.title,
              destination: payload.destination,
              description: payload.description ?? '',
              startDate: new Date(payload.startDate),
              endDate: new Date(payload.endDate),
              budgetPaise: payload.budgetPaise ?? 0,
              createdBy: userId,
            },
          ],
          { session }
        )
      : [
          await SharedTrip.create({
            title: payload.title,
            destination: payload.destination,
            description: payload.description ?? '',
            startDate: new Date(payload.startDate),
            endDate: new Date(payload.endDate),
            budgetPaise: payload.budgetPaise ?? 0,
            createdBy: userId,
          }),
        ]);

    const ownerMemberPayload = {
      sharedTripId: trip._id,
      userId,
      invitedEmail: userEmail,
      role: 'owner',
      status: 'active',
      invitedBy: userId,
      respondedAt: new Date(),
    };
    if (session) {
      await TripMember.create([ownerMemberPayload], { session });
    } else {
      await TripMember.create(ownerMemberPayload);
    }

    await recordAuditLog(
      {
        sharedTripId: trip._id,
        entityType: 'shared_trip',
        entityId: trip._id,
        actorId: userId,
        action: 'CREATE',
        summary: `Created shared trip "${trip.title}"`,
        metadata: { destination: trip.destination, budgetPaise: trip.budgetPaise },
      },
      session
    );

    if (payload.partnerEmail) {
      await invitePartnerInternal(trip, userId, payload.partnerEmail, session);
    }

    return trip.toJSON();
  });
}

async function invitePartnerInternal(trip, actorId, partnerEmail, session = null) {
  const normalizedEmail = partnerEmail.toLowerCase().trim();
  const partnerUser = await User.findOne({ email: normalizedEmail, isActive: true });
  if (!partnerUser) {
    throw new NotFoundError(`No registered my₹spend user found with email ${normalizedEmail}`);
  }

  if (String(partnerUser._id) === String(actorId)) {
    throw new BadRequestError('You cannot invite yourself to your own shared trip');
  }

  const existing = await TripMember.findOne({
    sharedTripId: trip._id,
    userId: partnerUser._id,
  });

  if (existing) {
    if (existing.status === 'active') {
      throw new ConflictError('User is already an active member of this shared trip');
    }
    if (existing.status === 'pending') {
      throw new ConflictError('An invitation is already pending for this user');
    }
    existing.status = 'pending';
    existing.invitedBy = actorId;
    existing.respondedAt = null;
    await existing.save(session ? { session } : undefined);
  } else {
    const memberPayload = {
      sharedTripId: trip._id,
      userId: partnerUser._id,
      invitedEmail: normalizedEmail,
      role: 'partner',
      status: 'pending',
      invitedBy: actorId,
    };
    if (session) {
      await TripMember.create([memberPayload], { session });
    } else {
      await TripMember.create(memberPayload);
    }
  }

  await recordAuditLog(
    {
      sharedTripId: trip._id,
      entityType: 'trip_member',
      entityId: partnerUser._id,
      actorId,
      action: 'INVITE',
      summary: `Invited partner ${normalizedEmail}`,
      metadata: { partnerUserId: String(partnerUser._id), partnerEmail: normalizedEmail },
    },
    session
  );

  return {
    userId: String(partnerUser._id),
    email: normalizedEmail,
    name: partnerUser.name,
    status: 'pending',
  };
}

export async function invitePartner(userId, tripId, { email, generateLink }) {
  const { trip } = await getTripAndAssertMember(tripId, userId, { requireOwner: true });

  let invitedMember = null;
  if (email) {
    invitedMember = await invitePartnerInternal(trip, userId, email);
  }

  let inviteLinkToken = null;
  if (generateLink) {
    inviteLinkToken = crypto.randomBytes(24).toString('hex');
    trip.inviteTokenHash = hashToken(inviteLinkToken);
    trip.inviteTokenExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await trip.save();
  }

  return {
    invitedMember,
    inviteToken: inviteLinkToken,
    inviteTokenExpiresAt: trip.inviteTokenExpiresAt,
  };
}

export async function joinByInviteToken(userId, userEmail, rawInviteToken) {
  const tokenHash = hashToken(rawInviteToken);
  const trip = await SharedTrip.findOne({ inviteTokenHash: tokenHash, isDeleted: false });

  if (!trip || !trip.inviteTokenExpiresAt || trip.inviteTokenExpiresAt.getTime() < Date.now()) {
    throw new BadRequestError('Invitation link is invalid or has expired');
  }

  return runInTransaction(async (session) => {
    const existing = await TripMember.findOne({
      sharedTripId: trip._id,
      userId,
    });

    if (existing) {
      if (existing.status === 'active') {
        return trip.toJSON();
      }
      existing.status = 'active';
      existing.respondedAt = new Date();
      await existing.save(session ? { session } : undefined);
    } else {
      const payload = {
        sharedTripId: trip._id,
        userId,
        invitedEmail: userEmail,
        role: 'partner',
        status: 'active',
        invitedBy: trip.createdBy,
        respondedAt: new Date(),
      };
      if (session) {
        await TripMember.create([payload], { session });
      } else {
        await TripMember.create(payload);
      }
    }

    await recordAuditLog(
      {
        sharedTripId: trip._id,
        entityType: 'trip_member',
        entityId: userId,
        actorId: userId,
        action: 'ACCEPT',
        summary: `${userEmail} joined shared trip via invite link`,
      },
      session
    );

    return trip.toJSON();
  });
}

export async function respondToInvitation(userId, userEmail, tripId, action) {
  const trip = await SharedTrip.findOne({ _id: tripId, isDeleted: false });
  if (!trip) {
    throw new NotFoundError('Shared trip not found');
  }

  const membership = await TripMember.findOne({
    sharedTripId: trip._id,
    userId,
    status: 'pending',
  });

  if (!membership) {
    throw new NotFoundError('No pending invitation found for this trip');
  }

  return runInTransaction(async (session) => {
    membership.status = action === 'accept' ? 'active' : 'rejected';
    membership.respondedAt = new Date();
    await membership.save(session ? { session } : undefined);

    await recordAuditLog(
      {
        sharedTripId: trip._id,
        entityType: 'trip_member',
        entityId: userId,
        actorId: userId,
        action: action === 'accept' ? 'ACCEPT' : 'REJECT',
        summary: `${userEmail} ${action === 'accept' ? 'accepted' : 'rejected'} the trip invitation`,
      },
      session
    );

    return {
      tripId: trip._id.toString(),
      status: membership.status,
    };
  });
}

export async function getSharedTripDashboard(userId, tripId) {
  const { trip } = await getTripAndAssertMember(tripId, userId);

  const [members, pendingMembers, expenses, settlements, auditLogs] = await Promise.all([
    getActiveMembersWithUsers(trip._id),
    TripMember.find({ sharedTripId: trip._id, status: 'pending' }).populate('userId', 'name email'),
    SharedExpense.find({ sharedTripId: trip._id, isDeleted: false }).sort({ expenseDate: -1 }),
    Settlement.find({ sharedTripId: trip._id, isDeleted: false }).sort({ settledAt: -1 }),
    AuditLog.find({ sharedTripId: trip._id }).sort({ createdAt: -1 }).limit(20),
  ]);

  const userMap = new Map(members.map((m) => [m.userId, m]));
  const summary = computeSharedTripBalances({ members, expenses, settlements });

  return {
    trip: trip.toJSON(),
    members,
    pendingMembers: pendingMembers.map((p) => ({
      id: p._id ? p._id.toString() : p.id,
      email: p.invitedEmail,
      name: p.userId?.name || p.invitedEmail,
      status: p.status,
    })),
    summary,
    expenses: expenses.map((e) => formatSharedExpenseDto(e, userMap)),
    settlements: settlements.map((s) => {
      const obj = typeof s.toJSON === 'function' ? s.toJSON() : { ...s };
      return {
        ...obj,
        fromUser: userMap.get(String(obj.fromUserId)) || { userId: String(obj.fromUserId) },
        toUser: userMap.get(String(obj.toUserId)) || { userId: String(obj.toUserId) },
      };
    }),
    auditLogs: auditLogs.map((a) => (typeof a.toJSON === 'function' ? a.toJSON() : a)),
  };
}

export async function updateSharedTrip(userId, tripId, payload) {
  const { trip } = await getTripAndAssertMember(tripId, userId, { requireOwner: true });

  const nextStart = payload.startDate ? new Date(payload.startDate) : trip.startDate;
  const nextEnd = payload.endDate ? new Date(payload.endDate) : trip.endDate;
  if (nextEnd < nextStart) {
    throw new BadRequestError('End date cannot be before start date');
  }

  if (payload.title !== undefined) trip.title = payload.title;
  if (payload.destination !== undefined) trip.destination = payload.destination;
  if (payload.description !== undefined) trip.description = payload.description;
  if (payload.budgetPaise !== undefined) trip.budgetPaise = payload.budgetPaise;
  if (payload.status !== undefined) trip.status = payload.status;
  trip.startDate = nextStart;
  trip.endDate = nextEnd;

  await trip.save();
  await recordAuditLog({
    sharedTripId: trip._id,
    entityType: 'shared_trip',
    entityId: trip._id,
    actorId: userId,
    action: 'UPDATE',
    summary: `Updated shared trip "${trip.title}"`,
  });

  return trip.toJSON();
}

export async function deleteSharedTrip(userId, tripId) {
  const { trip } = await getTripAndAssertMember(tripId, userId, { requireOwner: true });
  trip.isDeleted = true;
  await trip.save();
  await recordAuditLog({
    sharedTripId: trip._id,
    entityType: 'shared_trip',
    entityId: trip._id,
    actorId: userId,
    action: 'DELETE',
    summary: `Deleted shared trip "${trip.title}"`,
  });
  return { id: trip._id.toString() };
}

export async function listSharedExpenses(userId, tripId) {
  await getTripAndAssertMember(tripId, userId);
  const [members, expenses] = await Promise.all([
    getActiveMembersWithUsers(tripId),
    SharedExpense.find({ sharedTripId: tripId, isDeleted: false }).sort({ expenseDate: -1 }),
  ]);
  const userMap = new Map(members.map((m) => [m.userId, m]));
  return expenses.map((e) => formatSharedExpenseDto(e, userMap));
}

export async function createSharedExpense(userId, tripId, payload) {
  await getTripAndAssertMember(tripId, userId);
  const members = await getActiveMembersWithUsers(tripId);
  const activeMemberIds = members.map((m) => m.userId);
  const userMap = new Map(members.map((m) => [m.userId, m]));

  const { primaryPaidBy, normalizedContributions } = normalizeContributions({
    totalAmountPaise: payload.totalAmountPaise,
    paidBy: payload.paidBy || userId,
    contributions: payload.contributions,
    activeMemberIds,
  });

  const computedSplits = computeSplits({
    totalAmountPaise: payload.totalAmountPaise,
    splitType: payload.splitType,
    participantIds: activeMemberIds,
    splitInputs: payload.splits,
  });

  return runInTransaction(async (session) => {
    const expensePayload = {
      sharedTripId: tripId,
      title: payload.title,
      categoryName: payload.categoryName || 'Travel',
      description: payload.description ?? '',
      totalAmountPaise: payload.totalAmountPaise,
      paymentMethod: payload.paymentMethod,
      expenseDate: payload.expenseDate ? new Date(payload.expenseDate) : new Date(),
      paidBy: primaryPaidBy,
      contributions: normalizedContributions,
      splitType: payload.splitType,
      splits: computedSplits,
      isRefund: Boolean(payload.isRefund),
      createdBy: userId,
    };

    const [expense] = session
      ? await SharedExpense.create([expensePayload], { session })
      : [await SharedExpense.create(expensePayload)];

    await recordAuditLog(
      {
        sharedTripId: tripId,
        entityType: 'shared_expense',
        entityId: expense._id,
        actorId: userId,
        action: 'CREATE',
        summary: `${payload.isRefund ? 'Recorded refund' : 'Added shared expense'} "${payload.title}"`,
        metadata: {
          totalAmountPaise: payload.totalAmountPaise,
          splitType: payload.splitType,
          isRefund: Boolean(payload.isRefund),
        },
      },
      session
    );

    return formatSharedExpenseDto(expense, userMap);
  });
}

export async function updateSharedExpense(userId, tripId, expenseId, payload) {
  const { trip } = await getTripAndAssertMember(tripId, userId);
  const expense = await SharedExpense.findOne({
    _id: expenseId,
    sharedTripId: tripId,
    isDeleted: false,
  });
  if (!expense) {
    throw new NotFoundError('Shared expense not found');
  }

  if (
    String(expense.createdBy) !== String(userId) &&
    String(trip.createdBy) !== String(userId)
  ) {
    throw new ForbiddenError('Only the expense creator or trip owner can edit this expense');
  }

  const members = await getActiveMembersWithUsers(tripId);
  const activeMemberIds = members.map((m) => m.userId);
  const userMap = new Map(members.map((m) => [m.userId, m]));

  const nextTotal = payload.totalAmountPaise ?? expense.totalAmountPaise;
  const nextSplitType = payload.splitType ?? expense.splitType;
  const nextPaidBy = payload.paidBy ?? expense.paidBy;
  const nextContributions =
    payload.contributions !== undefined
      ? payload.contributions
      : payload.totalAmountPaise !== undefined && expense.contributions.length === 1
        ? [{ userId: String(nextPaidBy), amountPaise: nextTotal }]
        : expense.contributions;

  const { primaryPaidBy, normalizedContributions } = normalizeContributions({
    totalAmountPaise: nextTotal,
    paidBy: nextPaidBy,
    contributions: nextContributions,
    activeMemberIds,
  });

  const needsRecomputeSplits =
    payload.totalAmountPaise !== undefined ||
    payload.splitType !== undefined ||
    payload.splits !== undefined;

  const nextSplits = needsRecomputeSplits
    ? computeSplits({
        totalAmountPaise: nextTotal,
        splitType: nextSplitType,
        participantIds: activeMemberIds,
        splitInputs: payload.splits !== undefined ? payload.splits : expense.splits,
      })
    : expense.splits;

  if (payload.title !== undefined) expense.title = payload.title;
  if (payload.categoryName !== undefined) expense.categoryName = payload.categoryName;
  if (payload.description !== undefined) expense.description = payload.description;
  if (payload.paymentMethod !== undefined) expense.paymentMethod = payload.paymentMethod;
  if (payload.expenseDate !== undefined) expense.expenseDate = new Date(payload.expenseDate);
  if (payload.isRefund !== undefined) expense.isRefund = payload.isRefund;

  expense.totalAmountPaise = nextTotal;
  expense.paidBy = primaryPaidBy;
  expense.contributions = normalizedContributions;
  expense.splitType = nextSplitType;
  expense.splits = nextSplits;

  await expense.save();
  await recordAuditLog({
    sharedTripId: tripId,
    entityType: 'shared_expense',
    entityId: expense._id,
    actorId: userId,
    action: 'UPDATE',
    summary: `Updated shared expense "${expense.title}"`,
    metadata: { totalAmountPaise: expense.totalAmountPaise, splitType: expense.splitType },
  });

  return formatSharedExpenseDto(expense, userMap);
}

export async function deleteSharedExpense(userId, tripId, expenseId) {
  const { trip } = await getTripAndAssertMember(tripId, userId);
  const expense = await SharedExpense.findOne({
    _id: expenseId,
    sharedTripId: tripId,
    isDeleted: false,
  });
  if (!expense) {
    throw new NotFoundError('Shared expense not found');
  }

  if (
    String(expense.createdBy) !== String(userId) &&
    String(trip.createdBy) !== String(userId)
  ) {
    throw new ForbiddenError('Only the expense creator or trip owner can delete this expense');
  }

  expense.isDeleted = true;
  await expense.save();

  await recordAuditLog({
    sharedTripId: tripId,
    entityType: 'shared_expense',
    entityId: expense._id,
    actorId: userId,
    action: 'DELETE',
    summary: `Deleted shared expense "${expense.title}"`,
    metadata: { totalAmountPaise: expense.totalAmountPaise },
  });

  return { id: expense._id.toString() };
}

export async function listSettlements(userId, tripId) {
  await getTripAndAssertMember(tripId, userId);
  const [members, expenses, settlements] = await Promise.all([
    getActiveMembersWithUsers(tripId),
    SharedExpense.find({ sharedTripId: tripId, isDeleted: false }),
    Settlement.find({ sharedTripId: tripId, isDeleted: false }).sort({ settledAt: -1 }),
  ]);

  const userMap = new Map(members.map((m) => [m.userId, m]));
  const balances = computeSharedTripBalances({ members, expenses, settlements });

  return {
    balances,
    settlements: settlements.map((s) => {
      const obj = typeof s.toJSON === 'function' ? s.toJSON() : { ...s };
      return {
        ...obj,
        fromUser: userMap.get(String(obj.fromUserId)),
        toUser: userMap.get(String(obj.toUserId)),
      };
    }),
  };
}

export async function recordSettlement(userId, tripId, payload, headerIdempotencyKey = null) {
  await getTripAndAssertMember(tripId, userId);

  const idempotencyKey = payload.idempotencyKey || headerIdempotencyKey || undefined;
  if (idempotencyKey) {
    const duplicate = await Settlement.findOne({
      sharedTripId: tripId,
      idempotencyKey,
      isDeleted: false,
    });
    if (duplicate) {
      throw new ConflictError(
        'Duplicate settlement request detected',
        ERROR_CODES.DUPLICATE_RESOURCE
      );
    }
  }

  const [members, expenses, existingSettlements] = await Promise.all([
    getActiveMembersWithUsers(tripId),
    SharedExpense.find({ sharedTripId: tripId, isDeleted: false }),
    Settlement.find({ sharedTripId: tripId, isDeleted: false }),
  ]);

  const memberIds = new Set(members.map((m) => m.userId));
  if (!memberIds.has(String(payload.fromUserId)) || !memberIds.has(String(payload.toUserId))) {
    throw new BadRequestError('Both settlement participants must be active trip members');
  }

  const balances = computeSharedTripBalances({
    members,
    expenses,
    settlements: existingSettlements,
  });

  const fromMember = balances.memberBalances.find((m) => m.userId === String(payload.fromUserId));
  const toMember = balances.memberBalances.find((m) => m.userId === String(payload.toUserId));

  const maxSettleablePaise = Math.min(
    fromMember && fromMember.netBalancePaise < 0 ? Math.abs(fromMember.netBalancePaise) : 0,
    toMember && toMember.netBalancePaise > 0 ? toMember.netBalancePaise : 0
  );

  if (maxSettleablePaise <= 0) {
    throw new ConflictError('No outstanding balance exists between these members');
  }

  if (payload.amountPaise > maxSettleablePaise) {
    throw new BadRequestError(
      `Settlement amount (${payload.amountPaise} paise) exceeds remaining owed balance (${maxSettleablePaise} paise)`
    );
  }

  return runInTransaction(async (session) => {
    const settlementPayload = {
      sharedTripId: tripId,
      fromUserId: payload.fromUserId,
      toUserId: payload.toUserId,
      amountPaise: payload.amountPaise,
      method: payload.method || 'upi',
      settledAt: payload.settledAt ? new Date(payload.settledAt) : new Date(),
      note: payload.note ?? '',
      idempotencyKey,
      createdBy: userId,
    };

    const [settlement] = session
      ? await Settlement.create([settlementPayload], { session })
      : [await Settlement.create(settlementPayload)];

    await recordAuditLog(
      {
        sharedTripId: tripId,
        entityType: 'settlement',
        entityId: settlement._id,
        actorId: userId,
        action: 'SETTLE',
        summary: `Recorded settlement of ${payload.amountPaise} paise`,
        metadata: {
          fromUserId: payload.fromUserId,
          toUserId: payload.toUserId,
          amountPaise: payload.amountPaise,
          method: payload.method,
        },
      },
      session
    );

    return settlement.toJSON();
  });
}
