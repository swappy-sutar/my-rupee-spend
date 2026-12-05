import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../constants/httpStatus.js';
import { AuditLog } from '../models/AuditLog.js';
import { Settlement } from '../models/Settlement.js';
import { SharedExpense } from '../models/SharedExpense.js';
import { SharedTrip } from '../models/SharedTrip.js';
import { TripInvitation } from '../models/TripInvitation.js';
import { TripMember } from '../models/TripMember.js';
import { User } from '../models/User.js';
import {
  emitTripEvent,
  getTripPresenceSnapshot,
  SHARED_TRIP_EVENTS,
} from '../socket/socketServer.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
} from '../utils/AppError.js';
import { runInTransaction } from '../utils/dbTransaction.js';
import {
  computeSharedTripBalances,
  computeSplits,
  normalizeContributions,
} from '../utils/splitCalculator.js';
import { hashToken } from '../utils/token.js';

const INVITE_CODE_TTL_MS = 10 * 60 * 1000;
const MAX_JOIN_FAILED_ATTEMPTS = 5;
const JOIN_LOCKOUT_MS = 15 * 60 * 1000;

// In-memory brute-force lockout per userId: Map<userId, { count: number, lockedUntil: number }>
const joinAttemptTracker = new Map();

function hashInvitationCode(code) {
  return crypto
    .createHmac('sha256', env.JWT_REFRESH_SECRET)
    .update(String(code).trim())
    .digest('hex');
}

function generateSecureNumericCode(length = 6) {
  const min = 10 ** (length - 1);
  const max = 10 ** length;
  return String(crypto.randomInt(min, max));
}

function assertJoinNotLocked(userId) {
  const key = String(userId);
  const entry = joinAttemptTracker.get(key);
  if (!entry) return;
  if (entry.lockedUntil && entry.lockedUntil > Date.now()) {
    const minutesLeft = Math.ceil((entry.lockedUntil - Date.now()) / 60000);
    throw new TooManyRequestsError(
      `Too many failed invitation code attempts. Try again in ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'}.`
    );
  }
  if (entry.lockedUntil && entry.lockedUntil <= Date.now()) {
    joinAttemptTracker.delete(key);
  }
}

function recordFailedJoinAttempt(userId) {
  const key = String(userId);
  const prev = joinAttemptTracker.get(key) || { count: 0, lockedUntil: 0 };
  const nextCount = prev.count + 1;
  const lockedUntil = nextCount >= MAX_JOIN_FAILED_ATTEMPTS ? Date.now() + JOIN_LOCKOUT_MS : 0;
  joinAttemptTracker.set(key, { count: nextCount, lockedUntil });
}

function clearJoinAttempts(userId) {
  joinAttemptTracker.delete(String(userId));
}

export function resetJoinAttemptTracker() {
  joinAttemptTracker.clear();
}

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
  }).populate('userId', 'name email avatarUrl');

  return members.map((m) => {
    const obj = typeof m.toJSON === 'function' ? m.toJSON() : { ...m };
    const userObj = obj.userId && typeof obj.userId === 'object' ? obj.userId : null;
    return {
      id: obj.id || obj._id?.toString(),
      userId: userObj ? userObj.id || userObj._id?.toString() : String(obj.userId),
      name: userObj?.name || obj.invitedEmail || 'Partner',
      email: userObj?.email || obj.invitedEmail || '',
      avatarUrl: userObj?.avatarUrl || null,
      role: obj.role,
      status: obj.status,
      joinedAt: obj.joinedAt || obj.respondedAt || obj.createdAt || null,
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
            'name email avatarUrl'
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
      name: userObj?.name || obj.invitedEmail || 'Partner',
      email: userObj?.email || obj.invitedEmail || '',
      avatarUrl: userObj?.avatarUrl || null,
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
      joinedAt: new Date(),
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

export async function createInvitationCode(
  userId,
  tripId,
  { codeLength = 6, expiresInMinutes = 10 } = {}
) {
  const { trip } = await getTripAndAssertMember(tripId, userId, { requireOwner: true });

  const normalizedLength = Math.min(6, Math.max(4, Number(codeLength) || 6));
  const ttlMs = Math.max(1, Number(expiresInMinutes) || 10) * 60 * 1000;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);

  let code = null;
  let codeHash = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateSecureNumericCode(normalizedLength);
    const candidateHash = hashInvitationCode(candidate);
    const collision = await TripInvitation.findOne({
      codeHash: candidateHash,
      status: 'ACTIVE',
      expiresAt: { $gt: now },
    }).select('_id');
    if (!collision) {
      code = candidate;
      codeHash = candidateHash;
      break;
    }
  }

  if (!code || !codeHash) {
    throw new ConflictError('Unable to generate a unique invitation code. Please try again.');
  }

  // Revoke any existing active codes for this trip so only one active code exists at a time
  await TripInvitation.updateMany(
    { sharedTripId: trip._id, status: 'ACTIVE' },
    { $set: { status: 'REVOKED', revokedAt: now } }
  );

  const invitation = await TripInvitation.create({
    sharedTripId: trip._id,
    invitedBy: userId,
    codeHash,
    codeLength: normalizedLength,
    expiresAt,
    status: 'ACTIVE',
  });

  await recordAuditLog({
    sharedTripId: trip._id,
    entityType: 'trip_invitation',
    entityId: invitation._id,
    actorId: userId,
    action: 'INVITE_CODE_GENERATED',
    summary: `Generated ${normalizedLength}-digit partner invitation code`,
    metadata: { codeLength: normalizedLength, expiresAt },
  });

  return {
    id: invitation._id.toString(),
    sharedTripId: trip._id.toString(),
    tripTitle: trip.title,
    code,
    codeLength: normalizedLength,
    expiresAt: invitation.expiresAt,
    status: invitation.status,
    createdAt: invitation.createdAt,
  };
}

export async function getActiveInvitation(userId, tripId) {
  const { trip } = await getTripAndAssertMember(tripId, userId, { requireOwner: true });
  const now = new Date();

  await TripInvitation.updateMany(
    { sharedTripId: trip._id, status: 'ACTIVE', expiresAt: { $lte: now } },
    { $set: { status: 'EXPIRED' } }
  );

  const active = await TripInvitation.findOne({
    sharedTripId: trip._id,
    status: 'ACTIVE',
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  return active ? active.toJSON() : null;
}

export async function revokeInvitation(userId, tripId, invitationId) {
  const { trip } = await getTripAndAssertMember(tripId, userId, { requireOwner: true });
  const invitation = await TripInvitation.findOne({
    _id: invitationId,
    sharedTripId: trip._id,
  });

  if (!invitation) {
    throw new NotFoundError('Invitation not found');
  }

  if (invitation.status === 'USED') {
    throw new ConflictError('Cannot revoke an invitation that has already been redeemed');
  }

  if (invitation.status !== 'REVOKED') {
    invitation.status = 'REVOKED';
    invitation.revokedAt = new Date();
    await invitation.save();

    await recordAuditLog({
      sharedTripId: trip._id,
      entityType: 'trip_invitation',
      entityId: invitation._id,
      actorId: userId,
      action: 'INVITE_CODE_REVOKED',
      summary: 'Revoked partner invitation code',
    });
  }

  return invitation.toJSON();
}

export async function joinByInvitationCode(userId, userEmail, rawCode) {
  assertJoinNotLocked(userId);

  const normalizedCode = String(rawCode || '').trim();
  if (!/^\d{4,6}$/.test(normalizedCode)) {
    recordFailedJoinAttempt(userId);
    throw new BadRequestError('Invitation code must be 4 to 6 numeric digits');
  }

  const codeHash = hashInvitationCode(normalizedCode);

  const result = await runInTransaction(async (session) => {
    const now = new Date();
    const invitationQuery = TripInvitation.findOne({ codeHash }).sort({ createdAt: -1 });
    if (session) invitationQuery.session(session);
    const invitation = await invitationQuery;

    if (!invitation || invitation.status !== 'ACTIVE') {
      recordFailedJoinAttempt(userId);
      throw new BadRequestError('Invalid, expired, or revoked invitation code');
    }

    if (invitation.expiresAt.getTime() <= now.getTime()) {
      invitation.status = 'EXPIRED';
      await invitation.save(session ? { session } : undefined);
      recordFailedJoinAttempt(userId);
      throw new BadRequestError('Invalid, expired, or revoked invitation code');
    }

    const tripQuery = SharedTrip.findOne({ _id: invitation.sharedTripId, isDeleted: false });
    if (session) tripQuery.session(session);
    const trip = await tripQuery;

    if (!trip) {
      recordFailedJoinAttempt(userId);
      throw new BadRequestError('Invalid, expired, or revoked invitation code');
    }

    const existingQuery = TripMember.findOne({ sharedTripId: trip._id, userId });
    if (session) existingQuery.session(session);
    const existing = await existingQuery;

    if (existing && existing.status === 'active') {
      throw new ConflictError('You have already joined this shared trip');
    }

    const activeCountQuery = TripMember.countDocuments({
      sharedTripId: trip._id,
      status: 'active',
    });
    if (session) activeCountQuery.session(session);
    const activeCount = await activeCountQuery;

    if (activeCount >= (trip.maxMembers || 10)) {
      throw new BadRequestError('This shared trip has reached its member capacity');
    }

    const consumed = await TripInvitation.findOneAndUpdate(
      {
        _id: invitation._id,
        status: 'ACTIVE',
        expiresAt: { $gt: now },
      },
      {
        $set: {
          status: 'USED',
          usedBy: userId,
          usedAt: now,
        },
      },
      { new: true, session: session || undefined }
    );

    if (!consumed) {
      throw new ConflictError('This invitation code has already been redeemed or expired');
    }

    if (existing) {
      existing.status = 'active';
      existing.role = existing.role || 'partner';
      existing.invitedEmail = userEmail || existing.invitedEmail || '';
      existing.joinedAt = now;
      existing.respondedAt = now;
      await existing.save(session ? { session } : undefined);
    } else {
      const memberPayload = {
        sharedTripId: trip._id,
        userId,
        invitedEmail: userEmail || '',
        role: 'partner',
        status: 'active',
        invitedBy: invitation.invitedBy,
        joinedAt: now,
        respondedAt: now,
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
        entityId: userId,
        actorId: userId,
        action: 'JOIN_BY_CODE',
        summary: `${userEmail || 'Partner'} joined shared trip via invitation code`,
      },
      session
    );

    return trip.toJSON();
  });

  clearJoinAttempts(userId);

  const members = await getActiveMembersWithUsers(result.id);
  emitTripEvent(result.id, SHARED_TRIP_EVENTS.TRIP_MEMBER_JOINED, {
    entityId: userId,
    action: 'MEMBER_JOINED',
    data: { trip: result, members },
    actorId: userId,
  });

  return {
    trip: result,
    members,
  };
}

export async function listTripMembers(userId, tripId) {
  await getTripAndAssertMember(tripId, userId);
  const members = await getActiveMembersWithUsers(tripId);
  return {
    members,
    presence: getTripPresenceSnapshot(tripId),
  };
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
    presence: getTripPresenceSnapshot(trip._id),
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

async function recomputeSummaryForTrip(tripId, existingMembers = null) {
  const [members, expenses, settlements] = await Promise.all([
    existingMembers ? Promise.resolve(existingMembers) : getActiveMembersWithUsers(tripId),
    SharedExpense.find({ sharedTripId: tripId, isDeleted: false }),
    Settlement.find({ sharedTripId: tripId, isDeleted: false }),
  ]);
  return computeSharedTripBalances({ members, expenses, settlements });
}

export async function updateSharedTrip(userId, tripId, payload) {
  const { trip } = await getTripAndAssertMember(tripId, userId, { requireOwner: true });

  const nextStart = payload.startDate ? new Date(payload.startDate) : trip.startDate;
  const nextEnd = payload.endDate ? new Date(payload.endDate) : trip.endDate;
  if (nextEnd < nextStart) {
    throw new BadRequestError('End date cannot be before start date');
  }

  const budgetChanged =
    payload.budgetPaise !== undefined && payload.budgetPaise !== trip.budgetPaise;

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

  const tripDto = trip.toJSON();
  emitTripEvent(trip._id, SHARED_TRIP_EVENTS.TRIP_UPDATED, {
    entityId: trip._id,
    action: 'UPDATED',
    data: { trip: tripDto },
    actorId: userId,
  });

  if (budgetChanged) {
    emitTripEvent(trip._id, SHARED_TRIP_EVENTS.BUDGET_UPDATED, {
      entityId: trip._id,
      action: 'BUDGET_UPDATED',
      data: { budgetPaise: tripDto.budgetPaise, trip: tripDto },
      actorId: userId,
    });
  }

  return tripDto;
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
  emitTripEvent(trip._id, SHARED_TRIP_EVENTS.TRIP_DELETED, {
    entityId: trip._id,
    action: 'DELETED',
    data: { tripId: trip._id.toString() },
    actorId: userId,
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

  const createdExpense = await runInTransaction(async (session) => {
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

  const summary = await recomputeSummaryForTrip(tripId, members);
  emitTripEvent(tripId, SHARED_TRIP_EVENTS.EXPENSE_CREATED, {
    entityId: createdExpense.id,
    action: 'CREATED',
    data: { expense: createdExpense, summary },
    actorId: userId,
  });

  return createdExpense;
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

  const updatedExpense = formatSharedExpenseDto(expense, userMap);
  const summary = await recomputeSummaryForTrip(tripId, members);
  emitTripEvent(tripId, SHARED_TRIP_EVENTS.EXPENSE_UPDATED, {
    entityId: updatedExpense.id,
    action: 'UPDATED',
    data: { expense: updatedExpense, summary },
    actorId: userId,
  });

  return updatedExpense;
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

  const summary = await recomputeSummaryForTrip(tripId);
  emitTripEvent(tripId, SHARED_TRIP_EVENTS.EXPENSE_DELETED, {
    entityId: expense._id,
    action: 'DELETED',
    data: { expenseId: expense._id.toString(), summary },
    actorId: userId,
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
  const { trip } = await getTripAndAssertMember(tripId, userId);

  const isParticipant =
    String(userId) === String(payload.fromUserId) ||
    String(userId) === String(payload.toUserId);
  const isTripOwner = String(userId) === String(trip.createdBy);
  if (!isParticipant && !isTripOwner) {
    throw new ForbiddenError('Only settlement participants or the trip owner can record a settlement');
  }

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

  const createdSettlement = await runInTransaction(async (session) => {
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

  const userMap = new Map(members.map((m) => [m.userId, m]));
  const enrichedSettlement = {
    ...createdSettlement,
    fromUser: userMap.get(String(createdSettlement.fromUserId)) || {
      userId: String(createdSettlement.fromUserId),
    },
    toUser: userMap.get(String(createdSettlement.toUserId)) || {
      userId: String(createdSettlement.toUserId),
    },
  };
  const summary = await recomputeSummaryForTrip(tripId, members);
  emitTripEvent(tripId, SHARED_TRIP_EVENTS.SETTLEMENT_CREATED, {
    entityId: createdSettlement.id,
    action: 'CREATED',
    data: { settlement: enrichedSettlement, summary },
    actorId: userId,
  });

  return createdSettlement;
}
