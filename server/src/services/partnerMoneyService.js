import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog.js';
import { Expense } from '../models/Expense.js';
import { PartnerConnection } from '../models/PartnerConnection.js';
import { PartnerNotification } from '../models/PartnerNotification.js';
import { PartnerRepayment } from '../models/PartnerRepayment.js';
import {
  isNonRepayableTransferType,
  PartnerTransfer,
  TRANSFER_TYPES,
} from '../models/PartnerTransfer.js';
import { SharedTrip } from '../models/SharedTrip.js';
import { TripMember } from '../models/TripMember.js';
import { User } from '../models/User.js';
import { emitUserEvent, PARTNER_MONEY_EVENTS } from '../socket/socketServer.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../utils/AppError.js';
import { getZonedDateParts, parseDateBoundaryToUtc } from '../utils/dateTz.js';
import { runInTransaction } from '../utils/dbTransaction.js';

function formatInrFromPaise(paise) {
  const rupees = Number(paise || 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

function buildPairKey(userAId, userBId) {
  return [String(userAId), String(userBId)].sort().join(':');
}

function getMonthDateBoundsUtc(year, month, timeZone = 'Asia/Kolkata') {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startYmd = `${year}-${String(month).padStart(2, '0')}-01`;
  const endYmd = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return {
    startDate: parseDateBoundaryToUtc(startYmd, 'start', timeZone),
    endDate: parseDateBoundaryToUtc(endYmd, 'end', timeZone),
  };
}

function getYearDateBoundsUtc(year, timeZone = 'Asia/Kolkata') {
  return {
    startDate: parseDateBoundaryToUtc(`${year}-01-01`, 'start', timeZone),
    endDate: parseDateBoundaryToUtc(`${year}-12-31`, 'end', timeZone),
  };
}

async function createAuditEntry(
  { sharedTripId = null, entityType, entityId, actorId, action, summary, metadata = {} },
  session = null
) {
  if (!sharedTripId) {
    // AuditLog.sharedTripId is required for trip audits; skip if transfer is not tied to a shared trip.
    return;
  }
  const doc = { sharedTripId, entityType, entityId, actorId, action, summary, metadata };
  if (session) {
    await AuditLog.create([doc], { session });
  } else {
    await AuditLog.create(doc);
  }
}

async function createNotificationEntry(
  { userId, actorId, transferId = null, repaymentId = null, type, title, message, amountPaise = 0 },
  session = null
) {
  const doc = {
    userId,
    actorId,
    transferId,
    repaymentId,
    type,
    title,
    message,
    amountPaise,
    isRead: false,
  };
  if (session) {
    const [created] = await PartnerNotification.create([doc], { session });
    return created;
  }
  return PartnerNotification.create(doc);
}

async function findSharedRelationshipTripId(userAId, userBId) {
  const userATrips = await TripMember.find({
    userId: userAId,
    status: 'active',
  }).select('sharedTripId');

  const tripIds = userATrips.map((m) => m.sharedTripId);
  if (tripIds.length === 0) return null;

  const sharedMember = await TripMember.findOne({
    sharedTripId: { $in: tripIds },
    userId: userBId,
    status: 'active',
  }).select('sharedTripId');

  if (!sharedMember) return null;

  const activeTrip = await SharedTrip.findOne({
    _id: sharedMember.sharedTripId,
    isDeleted: false,
  }).select('_id');

  return activeTrip ? activeTrip._id : null;
}

async function assertPartnerRelationship(userId, partnerId) {
  if (!partnerId || String(userId) === String(partnerId)) {
    throw new BadRequestError('A valid partner different from yourself is required');
  }

  const partner = await User.findOne({ _id: partnerId, isActive: true }).select(
    'name email avatarUrl timezone'
  );
  if (!partner) {
    throw new NotFoundError('Partner account not found');
  }

  const pairKey = buildPairKey(userId, partnerId);
  const [directConn, sharedTripId] = await Promise.all([
    PartnerConnection.findOne({ pairKey, status: 'active' }).select('_id'),
    findSharedRelationshipTripId(userId, partnerId),
  ]);

  if (!directConn && !sharedTripId) {
    throw new ForbiddenError(
      'You can only transfer money with a connected partner. Connect via email or a Shared Trip first.'
    );
  }

  return { partner, sharedRelationshipId: sharedTripId };
}

async function hydrateTransfersForUser(transfers, currentUserId) {
  if (!transfers.length) return [];

  const userIds = Array.from(
    new Set(transfers.flatMap((t) => [String(t.senderId), String(t.receiverId)]))
  );
  const users = await User.find({ _id: { $in: userIds } }).select('name email avatarUrl');
  const userMap = new Map(
    users.map((u) => [
      u._id.toString(),
      { id: u._id.toString(), name: u.name, email: u.email, avatarUrl: u.avatarUrl || null },
    ])
  );

  const uid = String(currentUserId);
  return transfers.map((t) => {
    const json = typeof t.toJSON === 'function' ? t.toJSON() : { ...t, id: String(t._id || t.id) };
    const sender = userMap.get(String(t.senderId)) || { id: String(t.senderId), name: 'Partner' };
    const receiver = userMap.get(String(t.receiverId)) || {
      id: String(t.receiverId),
      name: 'Partner',
    };
    const direction = String(t.senderId) === uid ? 'SENT' : 'RECEIVED';
    const partner = direction === 'SENT' ? receiver : sender;
    const isNonRepayable = isNonRepayableTransferType(json.transferType);
    const progressPct =
      isNonRepayable || json.amountPaise <= 0
        ? 100
        : Math.min(100, Math.round((json.totalRepaidPaise / json.amountPaise) * 100));

    return {
      ...json,
      senderId: String(t.senderId),
      receiverId: String(t.receiverId),
      sender,
      receiver,
      partner,
      direction,
      repaymentProgressPct: progressPct,
    };
  });
}

function computeUserBalancesFromTransfers(transfers, userId) {
  const uid = String(userId);
  let totalSentPaise = 0;
  let totalReceivedPaise = 0;
  let totalRepaidToMePaise = 0;
  let totalRepaidByMePaise = 0;
  let outstandingReceivablePaise = 0;
  let outstandingPayablePaise = 0;
  let totalGiftsGivenPaise = 0;
  let totalGiftsReceivedPaise = 0;
  let totalSavingsGivenPaise = 0;
  let totalSavingsReceivedPaise = 0;
  let totalSupportGivenPaise = 0;
  let totalLoansIssuedPaise = 0;

  for (const t of transfers) {
    if (t.isDeleted || t.repaymentStatus === 'CANCELLED') continue;
    const isSender = String(t.senderId) === uid;

    if (isSender) {
      if (t.transferType === 'SAVING') {
        totalSavingsGivenPaise += t.amountPaise;
      } else {
        totalSentPaise += t.amountPaise;
      }
      totalRepaidToMePaise += t.totalRepaidPaise || 0;
      if (!isNonRepayableTransferType(t.transferType)) {
        outstandingReceivablePaise += t.outstandingPaise || 0;
      }
      if (t.transferType === 'GIFT') totalGiftsGivenPaise += t.amountPaise;
      if (t.transferType === 'SUPPORT') totalSupportGivenPaise += t.amountPaise;
      if (t.transferType === 'LOAN') totalLoansIssuedPaise += t.amountPaise;
    } else {
      if (t.transferType === 'SAVING') {
        totalSavingsReceivedPaise += t.amountPaise;
      } else {
        totalReceivedPaise += t.amountPaise;
      }
      totalRepaidByMePaise += t.totalRepaidPaise || 0;
      if (!isNonRepayableTransferType(t.transferType)) {
        outstandingPayablePaise += t.outstandingPaise || 0;
      }
      if (t.transferType === 'GIFT') totalGiftsReceivedPaise += t.amountPaise;
    }
  }

  return {
    totalSentPaise,
    totalReceivedPaise,
    totalRepaidToMePaise,
    totalRepaidByMePaise,
    outstandingReceivablePaise,
    outstandingPayablePaise,
    netOutstandingPaise: outstandingReceivablePaise - outstandingPayablePaise,
    totalGiftsGivenPaise,
    totalGiftsReceivedPaise,
    totalSavingsGivenPaise,
    totalSavingsReceivedPaise,
    totalSupportGivenPaise,
    totalLoansIssuedPaise,
  };
}

async function emitPartnerMoneySync({
  senderId,
  receiverId,
  eventName,
  entityId,
  action,
  transferDto = null,
  repaymentDto = null,
  notificationDto = null,
  actorId,
}) {
  const [senderTransfers, receiverTransfers] = await Promise.all([
    PartnerTransfer.find({
      $or: [{ senderId }, { receiverId: senderId }],
      isDeleted: false,
    }),
    PartnerTransfer.find({
      $or: [{ senderId: receiverId }, { receiverId }],
      isDeleted: false,
    }),
  ]);

  const senderBalances = computeUserBalancesFromTransfers(senderTransfers, senderId);
  const receiverBalances = computeUserBalancesFromTransfers(receiverTransfers, receiverId);

  emitUserEvent([senderId, receiverId], eventName, {
    entityId,
    action,
    data: {
      transfer: transferDto,
      repayment: repaymentDto,
    },
    actorId,
  });

  emitUserEvent(senderId, PARTNER_MONEY_EVENTS.BALANCE_UPDATED, {
    entityId,
    action: 'BALANCE_UPDATED',
    data: { balances: senderBalances },
    actorId,
  });

  emitUserEvent(receiverId, PARTNER_MONEY_EVENTS.BALANCE_UPDATED, {
    entityId,
    action: 'BALANCE_UPDATED',
    data: { balances: receiverBalances },
    actorId,
  });

  if (notificationDto) {
    emitUserEvent(notificationDto.userId, PARTNER_MONEY_EVENTS.NOTIFICATION, {
      entityId: notificationDto.id || notificationDto._id,
      action: 'NOTIFICATION',
      data: { notification: notificationDto },
      actorId,
    });
  }
}

export async function listConnectedPartners(userId) {
  const uid = String(userId);

  const [connections, myTripMemberships] = await Promise.all([
    PartnerConnection.find({ userIds: userId, status: 'active' }),
    TripMember.find({ userId, status: 'active' }).select('sharedTripId'),
  ]);

  const partnerTripMap = new Map();
  const partnerIdSet = new Set();

  for (const conn of connections) {
    for (const memberId of conn.userIds || []) {
      if (String(memberId) !== uid) {
        partnerIdSet.add(String(memberId));
      }
    }
  }

  const tripIds = myTripMemberships.map((m) => m.sharedTripId);
  if (tripIds.length > 0) {
    const [activeTrips, coMembers] = await Promise.all([
      SharedTrip.find({ _id: { $in: tripIds }, isDeleted: false }).select('_id title'),
      TripMember.find({
        sharedTripId: { $in: tripIds },
        userId: { $ne: userId },
        status: 'active',
      }).select('userId sharedTripId'),
    ]);
    const activeTripIds = new Set(activeTrips.map((t) => String(t._id)));

    for (const m of coMembers) {
      const tid = String(m.sharedTripId);
      if (!activeTripIds.has(tid)) continue;
      const pid = String(m.userId);
      partnerIdSet.add(pid);
      if (!partnerTripMap.has(pid)) partnerTripMap.set(pid, []);
      partnerTripMap.get(pid).push(tid);
    }
  }

  if (partnerIdSet.size === 0) return [];

  const users = await User.find({
    _id: { $in: Array.from(partnerIdSet) },
    isActive: true,
  }).select('name email avatarUrl');

  return users.map((u) => {
    const pid = u._id.toString();
    return {
      id: pid,
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl || null,
      sharedTripIds: partnerTripMap.get(pid) || [],
    };
  });
}

export async function connectPartnerByEmail(userId, partnerEmail) {
  const normalizedEmail = String(partnerEmail || '').trim().toLowerCase();
  if (!normalizedEmail) {
    throw new BadRequestError('Partner email is required');
  }

  const partner = await User.findOne({ email: normalizedEmail, isActive: true }).select(
    'name email avatarUrl'
  );
  if (!partner) {
    throw new NotFoundError('No active my₹spend account found with that email');
  }
  if (partner._id.toString() === String(userId)) {
    throw new BadRequestError('You cannot connect with your own account');
  }

  const currentUser = await User.findById(userId).select('name email');
  const pairKey = buildPairKey(userId, partner._id);

  let connection = await PartnerConnection.findOne({ pairKey });
  if (connection && connection.status === 'active') {
    return {
      partner: {
        id: partner._id.toString(),
        name: partner.name,
        email: partner.email,
        avatarUrl: partner.avatarUrl || null,
      },
      alreadyConnected: true,
    };
  }

  if (connection) {
    connection.status = 'active';
    connection.initiatedBy = userId;
    await connection.save();
  } else {
    connection = await PartnerConnection.create({
      userIds: [userId, partner._id],
      pairKey,
      initiatedBy: userId,
      status: 'active',
    });
  }

  const notification = await createNotificationEntry({
    userId: partner._id,
    actorId: userId,
    type: 'PARTNER_CONNECTED',
    title: 'Partner Connected',
    message: `${currentUser?.name || 'Your partner'} connected with you for Partner Money tracking.`,
  });

  emitUserEvent(partner._id, PARTNER_MONEY_EVENTS.NOTIFICATION, {
    entityId: notification._id,
    action: 'NOTIFICATION',
    data: { notification: notification.toJSON() },
    actorId: userId,
  });

  return {
    partner: {
      id: partner._id.toString(),
      name: partner.name,
      email: partner.email,
      avatarUrl: partner.avatarUrl || null,
    },
    alreadyConnected: false,
  };
}

export async function createPartnerTransfer(senderId, payload) {
  const { partner, sharedRelationshipId } = await assertPartnerRelationship(
    senderId,
    payload.receiverId
  );

  if (payload.idempotencyKey) {
    const existing = await PartnerTransfer.findOne({
      senderId,
      idempotencyKey: payload.idempotencyKey,
      isDeleted: false,
    });
    if (existing) {
      const [hydrated] = await hydrateTransfersForUser([existing], senderId);
      return hydrated;
    }
  }

  if (payload.linkedExpenseId) {
    const expense = await Expense.findOne({
      _id: payload.linkedExpenseId,
      isDeleted: false,
    }).select('_id');
    if (!expense) {
      throw new NotFoundError('Linked expense not found');
    }
  }

  const senderUser = await User.findById(senderId).select('name email');
  const isNonRepayable = isNonRepayableTransferType(payload.transferType);
  const transferDate = payload.transferDate ? new Date(payload.transferDate) : new Date();
  const expectedRepaymentDate =
    !isNonRepayable && payload.expectedRepaymentDate ? new Date(payload.expectedRepaymentDate) : null;

  const { transfer, notification } = await runInTransaction(async (session) => {
    const doc = {
      senderId,
      receiverId: partner._id,
      amountPaise: payload.amountPaise,
      currency: 'INR',
      transferType: payload.transferType,
      purpose: payload.purpose,
      paymentMethod: payload.paymentMethod,
      transactionReference: payload.transactionReference || '',
      description: payload.description || '',
      notes: payload.notes || '',
      transferDate,
      expectedRepaymentDate,
      repaymentStatus: isNonRepayable ? 'NOT_APPLICABLE' : 'PENDING',
      totalRepaidPaise: 0,
      outstandingPaise: isNonRepayable ? 0 : payload.amountPaise,
      sharedRelationshipId,
      linkedExpenseId: payload.linkedExpenseId || null,
      idempotencyKey: payload.idempotencyKey || undefined,
    };

    const created = session
      ? (await PartnerTransfer.create([doc], { session }))[0]
      : await PartnerTransfer.create(doc);

    await createAuditEntry(
      {
        sharedTripId: sharedRelationshipId,
        entityType: 'partner_transfer',
        entityId: created._id,
        actorId: senderId,
        action: 'CREATE',
        summary: `Sent ${formatInrFromPaise(payload.amountPaise)} (${payload.transferType})`,
        metadata: { amountPaise: payload.amountPaise, transferType: payload.transferType },
      },
      session
    );

    const notif = await createNotificationEntry(
      {
        userId: partner._id,
        actorId: senderId,
        transferId: created._id,
        type: 'TRANSFER_SENT',
        title: 'Money Received',
        message: `${senderUser?.name || 'Your partner'} sent you ${formatInrFromPaise(
          payload.amountPaise
        )} (${payload.transferType.toLowerCase()}).`,
        amountPaise: payload.amountPaise,
      },
      session
    );

    return { transfer: created, notification: notif };
  });

  const [hydratedForSender] = await hydrateTransfersForUser([transfer], senderId);
  const [hydratedForReceiver] = await hydrateTransfersForUser([transfer], partner._id);

  await emitPartnerMoneySync({
    senderId,
    receiverId: partner._id,
    eventName: PARTNER_MONEY_EVENTS.TRANSFER_CREATED,
    entityId: transfer._id,
    action: 'CREATED',
    transferDto: hydratedForReceiver,
    notificationDto: notification.toJSON(),
    actorId: senderId,
  });

  return hydratedForSender;
}

export async function listPartnerTransfers(userId, query = {}) {
  const {
    direction = 'all',
    status,
    transferType,
    partnerId,
    search,
    startDate,
    endDate,
    page = 1,
    limit = 20,
    timezone = 'Asia/Kolkata',
  } = query;

  const filter = { isDeleted: false };

  if (direction === 'sent') {
    filter.senderId = userId;
  } else if (direction === 'received') {
    filter.receiverId = userId;
  } else {
    filter.$or = [{ senderId: userId }, { receiverId: userId }];
  }

  if (partnerId && mongoose.Types.ObjectId.isValid(partnerId)) {
    const pid = new mongoose.Types.ObjectId(partnerId);
    if (direction === 'sent') {
      filter.receiverId = pid;
    } else if (direction === 'received') {
      filter.senderId = pid;
    } else {
      filter.$and = [
        { $or: [{ senderId: userId }, { receiverId: userId }] },
        { $or: [{ senderId: pid }, { receiverId: pid }] },
      ];
      delete filter.$or;
    }
  }

  if (status) {
    filter.repaymentStatus = status;
  }
  if (transferType) {
    filter.transferType = transferType;
  }

  if (startDate || endDate) {
    filter.transferDate = {};
    if (startDate) {
      const start = parseDateBoundaryToUtc(startDate, 'start', timezone);
      if (start) filter.transferDate.$gte = start;
    }
    if (endDate) {
      const end = parseDateBoundaryToUtc(endDate, 'end', timezone);
      if (end) filter.transferDate.$lte = end;
    }
    if (Object.keys(filter.transferDate).length === 0) {
      delete filter.transferDate;
    }
  }

  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const searchClause = {
      $or: [{ purpose: regex }, { description: regex }, { transactionReference: regex }],
    };
    if (filter.$and) {
      filter.$and.push(searchClause);
    } else if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchClause];
      delete filter.$or;
    } else {
      Object.assign(filter, searchClause);
    }
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [rows, total] = await Promise.all([
    PartnerTransfer.find(filter)
      .sort({ transferDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    PartnerTransfer.countDocuments(filter),
  ]);

  const items = await hydrateTransfersForUser(rows, userId);

  return {
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

export async function getPartnerTransferDetail(userId, transferId) {
  const transfer = await PartnerTransfer.findOne({ _id: transferId, isDeleted: false });
  if (!transfer) {
    throw new NotFoundError('Partner transfer not found');
  }

  const uid = String(userId);
  if (String(transfer.senderId) !== uid && String(transfer.receiverId) !== uid) {
    throw new ForbiddenError('You do not have access to this partner transfer');
  }

  const [hydrated] = await hydrateTransfersForUser([transfer], userId);
  const repayments = await PartnerRepayment.find({ transferId: transfer._id }).sort({
    repaymentDate: -1,
    createdAt: -1,
  });

  return {
    transfer: hydrated,
    repayments: repayments.map((r) => r.toJSON()),
  };
}

export async function recordPartnerRepayment(actorId, transferId, payload) {
  const transfer = await PartnerTransfer.findOne({ _id: transferId, isDeleted: false });
  if (!transfer) {
    throw new NotFoundError('Partner transfer not found');
  }

  const uid = String(actorId);
  const isSender = String(transfer.senderId) === uid;
  const isReceiver = String(transfer.receiverId) === uid;

  if (!isSender && !isReceiver) {
    throw new ForbiddenError('Only the sender or receiver can record a repayment');
  }

  if (isNonRepayableTransferType(transfer.transferType)) {
    throw new BadRequestError(`${transfer.transferType} transfers do not accept repayments`);
  }
  if (transfer.repaymentStatus === 'CANCELLED') {
    throw new BadRequestError('Cannot record repayment on a cancelled transfer');
  }
  if (transfer.repaymentStatus === 'REPAID' || transfer.outstandingPaise <= 0) {
    throw new BadRequestError('This transfer has already been fully repaid');
  }

  if (payload.idempotencyKey) {
    const existingRepayment = await PartnerRepayment.findOne({
      transferId: transfer._id,
      recordedBy: actorId,
      idempotencyKey: payload.idempotencyKey,
    });
    if (existingRepayment) {
      const latestTransfer = await PartnerTransfer.findById(transfer._id);
      const [hydrated] = await hydrateTransfersForUser([latestTransfer], actorId);
      return {
        transfer: hydrated,
        repayment: existingRepayment.toJSON(),
        idempotentReplay: true,
      };
    }
  }

  const actorUser = await User.findById(actorId).select('name');
  const notifyUserId = isSender ? transfer.receiverId : transfer.senderId;

  const { updatedTransfer, repayment, notification } = await runInTransaction(async (session) => {
    // Atomic conditional guard prevents concurrent overpayment even without replica sets.
    const currentQuery = PartnerTransfer.findOne({ _id: transfer._id, isDeleted: false });
    if (session) currentQuery.session(session);
    const current = await currentQuery;

    if (!current || current.repaymentStatus === 'CANCELLED') {
      throw new BadRequestError('Transfer is unavailable for repayment');
    }
    if (payload.amountPaise > current.outstandingPaise) {
      throw new BadRequestError(
        `Repayment exceeds remaining outstanding balance of ${formatInrFromPaise(
          current.outstandingPaise
        )}`
      );
    }

    const nextTotalRepaid = current.totalRepaidPaise + payload.amountPaise;
    const nextOutstanding = current.amountPaise - nextTotalRepaid;
    const nextStatus = nextOutstanding === 0 ? 'REPAID' : 'PARTIALLY_REPAID';

    const updateFilter = {
      _id: transfer._id,
      isDeleted: false,
      repaymentStatus: { $in: ['PENDING', 'PARTIALLY_REPAID'] },
      outstandingPaise: { $gte: payload.amountPaise },
    };
    const updateDoc = {
      $inc: {
        totalRepaidPaise: payload.amountPaise,
        outstandingPaise: -payload.amountPaise,
      },
      $set: {
        repaymentStatus: nextStatus,
      },
    };

    const updated = await PartnerTransfer.findOneAndUpdate(updateFilter, updateDoc, {
      new: true,
      ...(session ? { session } : {}),
    });

    if (!updated) {
      throw new ConflictError(
        'Repayment could not be applied because the transfer balance changed concurrently'
      );
    }

    const repaymentDoc = {
      transferId: transfer._id,
      senderId: transfer.senderId,
      receiverId: transfer.receiverId,
      recordedBy: actorId,
      amountPaise: payload.amountPaise,
      paymentMethod: payload.paymentMethod,
      transactionReference: payload.transactionReference || '',
      repaymentDate: payload.repaymentDate ? new Date(payload.repaymentDate) : new Date(),
      notes: payload.notes || '',
      idempotencyKey: payload.idempotencyKey || undefined,
    };

    const createdRepayment = session
      ? (await PartnerRepayment.create([repaymentDoc], { session }))[0]
      : await PartnerRepayment.create(repaymentDoc);

    await createAuditEntry(
      {
        sharedTripId: transfer.sharedRelationshipId,
        entityType: 'partner_repayment',
        entityId: createdRepayment._id,
        actorId,
        action: 'REPAY',
        summary: `Recorded repayment of ${formatInrFromPaise(payload.amountPaise)}`,
        metadata: {
          transferId: transfer._id.toString(),
          amountPaise: payload.amountPaise,
          remainingPaise: nextOutstanding,
        },
      },
      session
    );

    const notifMessage =
      nextOutstanding === 0
        ? `Transfer of ${formatInrFromPaise(transfer.amountPaise)} has been fully repaid.`
        : `${actorUser?.name || 'Your partner'} recorded a ${formatInrFromPaise(
            payload.amountPaise
          )} repayment. ${formatInrFromPaise(nextOutstanding)} is still outstanding.`;

    const notif = await createNotificationEntry(
      {
        userId: notifyUserId,
        actorId,
        transferId: transfer._id,
        repaymentId: createdRepayment._id,
        type: nextOutstanding === 0 ? 'TRANSFER_REPAID' : 'REPAYMENT_RECEIVED',
        title: nextOutstanding === 0 ? 'Transfer Fully Repaid' : 'Repayment Recorded',
        message: notifMessage,
        amountPaise: payload.amountPaise,
      },
      session
    );

    return { updatedTransfer: updated, repayment: createdRepayment, notification: notif };
  });

  const [hydratedForActor] = await hydrateTransfersForUser([updatedTransfer], actorId);
  const [hydratedForReceiver] = await hydrateTransfersForUser(
    [updatedTransfer],
    transfer.receiverId
  );

  await emitPartnerMoneySync({
    senderId: transfer.senderId,
    receiverId: transfer.receiverId,
    eventName: PARTNER_MONEY_EVENTS.REPAYMENT_CREATED,
    entityId: repayment._id,
    action: 'REPAID',
    transferDto: hydratedForReceiver,
    repaymentDto: repayment.toJSON(),
    notificationDto: notification.toJSON(),
    actorId,
  });

  return {
    transfer: hydratedForActor,
    repayment: repayment.toJSON(),
  };
}

export async function listTransferRepayments(userId, transferId) {
  const { repayments } = await getPartnerTransferDetail(userId, transferId);
  return repayments;
}

export async function updatePartnerTransfer(actorId, transferId, payload) {
  const transfer = await PartnerTransfer.findOne({ _id: transferId, isDeleted: false });
  if (!transfer) {
    throw new NotFoundError('Partner transfer not found');
  }
  if (String(transfer.senderId) !== String(actorId)) {
    throw new ForbiddenError('Only the sender can update this transfer');
  }
  if (transfer.repaymentStatus === 'CANCELLED') {
    throw new BadRequestError('Cannot update a cancelled transfer');
  }

  if (payload.transferType !== undefined && payload.transferType !== transfer.transferType) {
    if (transfer.totalRepaidPaise > 0 && isNonRepayableTransferType(payload.transferType)) {
      throw new BadRequestError(`Cannot change a transfer with repayments to ${payload.transferType}`);
    }
    transfer.transferType = payload.transferType;
  }

  if (payload.amountPaise !== undefined) {
    if (payload.amountPaise < transfer.totalRepaidPaise) {
      throw new BadRequestError(
        `Amount cannot be less than already repaid ${formatInrFromPaise(
          transfer.totalRepaidPaise
        )}`
      );
    }
    transfer.amountPaise = payload.amountPaise;
  }

  if (payload.purpose !== undefined) transfer.purpose = payload.purpose;
  if (payload.paymentMethod !== undefined) transfer.paymentMethod = payload.paymentMethod;
  if (payload.transactionReference !== undefined) {
    transfer.transactionReference = payload.transactionReference;
  }
  if (payload.description !== undefined) transfer.description = payload.description;
  if (payload.notes !== undefined) transfer.notes = payload.notes;
  if (payload.transferDate !== undefined) transfer.transferDate = new Date(payload.transferDate);
  if (payload.expectedRepaymentDate !== undefined) {
    transfer.expectedRepaymentDate = payload.expectedRepaymentDate
      ? new Date(payload.expectedRepaymentDate)
      : null;
  }

  if (isNonRepayableTransferType(transfer.transferType)) {
    transfer.outstandingPaise = 0;
    transfer.repaymentStatus = 'NOT_APPLICABLE';
    transfer.expectedRepaymentDate = null;
  } else {
    transfer.outstandingPaise = Math.max(0, transfer.amountPaise - transfer.totalRepaidPaise);
    if (transfer.outstandingPaise === 0) {
      transfer.repaymentStatus = 'REPAID';
    } else if (transfer.totalRepaidPaise > 0) {
      transfer.repaymentStatus = 'PARTIALLY_REPAID';
    } else {
      transfer.repaymentStatus = 'PENDING';
    }
  }

  await transfer.save();

  await createAuditEntry({
    sharedTripId: transfer.sharedRelationshipId,
    entityType: 'partner_transfer',
    entityId: transfer._id,
    actorId,
    action: 'UPDATE',
    summary: `Updated partner transfer "${transfer.purpose}"`,
  });

  const [hydratedForSender] = await hydrateTransfersForUser([transfer], actorId);
  const [hydratedForReceiver] = await hydrateTransfersForUser([transfer], transfer.receiverId);

  await emitPartnerMoneySync({
    senderId: transfer.senderId,
    receiverId: transfer.receiverId,
    eventName: PARTNER_MONEY_EVENTS.TRANSFER_UPDATED,
    entityId: transfer._id,
    action: 'UPDATED',
    transferDto: hydratedForReceiver,
    actorId,
  });

  return hydratedForSender;
}

export async function deletePartnerTransfer(actorId, transferId) {
  const transfer = await PartnerTransfer.findOne({ _id: transferId, isDeleted: false });
  if (!transfer) {
    throw new NotFoundError('Partner transfer not found');
  }
  if (String(transfer.senderId) !== String(actorId)) {
    throw new ForbiddenError('Only the sender can delete this transfer');
  }
  if (transfer.totalRepaidPaise > 0) {
    throw new BadRequestError('Cannot delete a transfer that already has repayments');
  }

  transfer.isDeleted = true;
  await transfer.save();

  await createAuditEntry({
    sharedTripId: transfer.sharedRelationshipId,
    entityType: 'partner_transfer',
    entityId: transfer._id,
    actorId,
    action: 'DELETE',
    summary: `Deleted partner transfer "${transfer.purpose}"`,
  });

  await emitPartnerMoneySync({
    senderId: transfer.senderId,
    receiverId: transfer.receiverId,
    eventName: PARTNER_MONEY_EVENTS.TRANSFER_UPDATED,
    entityId: transfer._id,
    action: 'DELETED',
    transferDto: { id: transfer._id.toString(), deleted: true },
    actorId,
  });

  return { id: transfer._id.toString() };
}

export async function cancelPartnerTransfer(actorId, transferId, reason = '') {
  const transfer = await PartnerTransfer.findOne({ _id: transferId, isDeleted: false });
  if (!transfer) {
    throw new NotFoundError('Partner transfer not found');
  }

  if (String(transfer.senderId) !== String(actorId)) {
    throw new ForbiddenError('Only the sender can cancel a transfer');
  }
  if (transfer.repaymentStatus === 'CANCELLED') {
    throw new BadRequestError('Transfer is already cancelled');
  }
  if (transfer.totalRepaidPaise > 0) {
    throw new BadRequestError('Cannot cancel a transfer that already has repayments');
  }

  transfer.repaymentStatus = 'CANCELLED';
  transfer.outstandingPaise = 0;
  transfer.cancelledAt = new Date();
  transfer.cancelledBy = actorId;
  transfer.cancelReason = reason || '';
  await transfer.save();

  const actorUser = await User.findById(actorId).select('name');
  const notification = await createNotificationEntry({
    userId: transfer.receiverId,
    actorId,
    transferId: transfer._id,
    type: 'TRANSFER_CANCELLED',
    title: 'Transfer Cancelled',
    message: `${actorUser?.name || 'Your partner'} cancelled the ${formatInrFromPaise(
      transfer.amountPaise
    )} transfer.`,
    amountPaise: transfer.amountPaise,
  });

  const [hydrated] = await hydrateTransfersForUser([transfer], actorId);

  await emitPartnerMoneySync({
    senderId: transfer.senderId,
    receiverId: transfer.receiverId,
    eventName: PARTNER_MONEY_EVENTS.TRANSFER_CANCELLED,
    entityId: transfer._id,
    action: 'CANCELLED',
    transferDto: hydrated,
    notificationDto: notification.toJSON(),
    actorId,
  });

  return hydrated;
}

export async function getPartnerMoneySummary(userId) {
  const transfers = await PartnerTransfer.find({
    $or: [{ senderId: userId }, { receiverId: userId }],
    isDeleted: false,
  });
  return computeUserBalancesFromTransfers(transfers, userId);
}

export async function getPartnerMoneyDashboard(userId, query = {}) {
  const [summary, partners, recentTransfers, outstandingList, notifications] = await Promise.all([
    getPartnerMoneySummary(userId),
    listConnectedPartners(userId),
    listPartnerTransfers(userId, { ...query, page: 1, limit: Number(query.limit) || 20 }),
    getOutstandingBalances(userId),
    listPartnerNotifications(userId, { limit: 15 }),
  ]);

  return {
    summary,
    partners,
    transfers: recentTransfers.items,
    pagination: recentTransfers.pagination,
    outstanding: outstandingList,
    notifications,
  };
}

export async function getOutstandingBalances(userId) {
  const transfers = await PartnerTransfer.find({
    $or: [{ senderId: userId }, { receiverId: userId }],
    isDeleted: false,
    repaymentStatus: { $in: ['PENDING', 'PARTIALLY_REPAID'] },
    outstandingPaise: { $gt: 0 },
  }).sort({ transferDate: -1 });

  const hydrated = await hydrateTransfersForUser(transfers, userId);

  const byPartnerMap = new Map();
  for (const t of hydrated) {
    const pid = t.partner.id;
    if (!byPartnerMap.has(pid)) {
      byPartnerMap.set(pid, {
        partner: t.partner,
        receivablePaise: 0,
        payablePaise: 0,
        netPaise: 0,
        transfersCount: 0,
      });
    }
    const entry = byPartnerMap.get(pid);
    entry.transfersCount += 1;
    if (t.direction === 'SENT') {
      entry.receivablePaise += t.outstandingPaise;
    } else {
      entry.payablePaise += t.outstandingPaise;
    }
    entry.netPaise = entry.receivablePaise - entry.payablePaise;
  }

  return {
    byPartner: Array.from(byPartnerMap.values()),
    openTransfers: hydrated,
  };
}

async function computePeriodReport(userId, startDate, endDate) {
  const uid = String(userId);

  // Fetch all transfers up to endDate so we can reconstruct historical outstanding balances accurately.
  const transfers = await PartnerTransfer.find({
    $or: [{ senderId: userId }, { receiverId: userId }],
    isDeleted: false,
    transferDate: { $lte: endDate },
  });

  const transferIds = transfers.map((t) => t._id);
  const repayments =
    transferIds.length > 0
      ? await PartnerRepayment.find({
          transferId: { $in: transferIds },
          repaymentDate: { $lte: endDate },
        })
      : [];

  const repaymentsByTransfer = new Map();
  for (const r of repayments) {
    const tid = String(r.transferId);
    if (!repaymentsByTransfer.has(tid)) repaymentsByTransfer.set(tid, []);
    repaymentsByTransfer.get(tid).push(r);
  }

  let totalMoneySentPaise = 0;
  let totalMoneyReceivedTransfersPaise = 0;
  let totalRepaymentsReceivedPaise = 0;
  let totalRepaymentsPaidPaise = 0;
  let totalLoansIssuedPaise = 0;
  let totalGiftsGivenPaise = 0;
  let totalGiftsReceivedPaise = 0;
  let totalSavingsGivenPaise = 0;
  let totalSavingsReceivedPaise = 0;
  let totalSupportGivenPaise = 0;
  let totalAdvancesGivenPaise = 0;
  let newTransfersCount = 0;
  let repaymentsCount = 0;

  let outstandingReceivableAsOfEndPaise = 0;
  let outstandingPayableAsOfEndPaise = 0;
  let fullyRepaidCount = 0;
  let partiallyRepaidCount = 0;
  let pendingCount = 0;

  const startMs = startDate.getTime();
  const endMs = endDate.getTime();

  for (const t of transfers) {
    const wasCancelledByEnd =
      t.repaymentStatus === 'CANCELLED' && (!t.cancelledAt || t.cancelledAt.getTime() <= endMs);
    if (wasCancelledByEnd) continue;

    const tDateMs = new Date(t.transferDate).getTime();
    const inPeriod = tDateMs >= startMs && tDateMs <= endMs;
    const isSender = String(t.senderId) === uid;
    const tRepayments = repaymentsByTransfer.get(String(t._id)) || [];

    if (inPeriod) {
      newTransfersCount += 1;
      if (isSender) {
        totalMoneySentPaise += t.amountPaise;
        if (t.transferType === 'LOAN') totalLoansIssuedPaise += t.amountPaise;
        if (t.transferType === 'GIFT') totalGiftsGivenPaise += t.amountPaise;
      if (t.transferType === 'SAVING') totalSavingsGivenPaise += t.amountPaise;
        if (t.transferType === 'SUPPORT') totalSupportGivenPaise += t.amountPaise;
        if (t.transferType === 'ADVANCE') totalAdvancesGivenPaise += t.amountPaise;
      } else {
        totalMoneyReceivedTransfersPaise += t.amountPaise;
        if (t.transferType === 'GIFT') totalGiftsReceivedPaise += t.amountPaise;
      if (t.transferType === 'SAVING') totalSavingsReceivedPaise += t.amountPaise;
      }
    }

    for (const r of tRepayments) {
      const rDateMs = new Date(r.repaymentDate).getTime();
      if (rDateMs >= startMs && rDateMs <= endMs) {
        repaymentsCount += 1;
        if (isSender) {
          totalRepaymentsReceivedPaise += r.amountPaise;
        } else {
          totalRepaymentsPaidPaise += r.amountPaise;
        }
      }
    }

    // Reconstruct historical balance as of endDate
    if (t.transferType !== 'GIFT') {
      const repaidAsOfEnd = Math.min(
        t.amountPaise,
        tRepayments.reduce((sum, r) => sum + r.amountPaise, 0)
      );
      const outstandingAsOfEnd = Math.max(0, t.amountPaise - repaidAsOfEnd);

      if (isSender) {
        outstandingReceivableAsOfEndPaise += outstandingAsOfEnd;
      } else {
        outstandingPayableAsOfEndPaise += outstandingAsOfEnd;
      }

      if (outstandingAsOfEnd === 0) {
        fullyRepaidCount += 1;
      } else if (repaidAsOfEnd > 0) {
        partiallyRepaidCount += 1;
      } else {
        pendingCount += 1;
      }
    }
  }

  return {
    periodStart: startDate.toISOString(),
    periodEnd: endDate.toISOString(),
    totalMoneySentPaise,
    totalMoneyReceivedBackPaise: totalRepaymentsReceivedPaise,
    totalMoneyReceivedTransfersPaise,
    totalRepaymentsPaidPaise,
    totalOutstandingPaise: outstandingReceivableAsOfEndPaise,
    outstandingReceivableAsOfEndPaise,
    outstandingPayableAsOfEndPaise,
    netOutstandingAsOfEndPaise:
      outstandingReceivableAsOfEndPaise - outstandingPayableAsOfEndPaise,
    totalLoansIssuedPaise,
    totalGiftsGivenPaise,
    totalGiftsReceivedPaise,
    totalSavingsGivenPaise,
    totalSavingsReceivedPaise,
    totalSupportGivenPaise,
    totalAdvancesGivenPaise,
    newTransfersCount,
    repaymentsCount,
    fullyRepaidCount,
    partiallyRepaidCount,
    pendingCount,
  };
}

export async function getMonthlyReport(userId, query = {}) {
  const timezone = query.timezone || 'Asia/Kolkata';
  const nowParts = getZonedDateParts(new Date(), timezone);

  let startDate;
  let endDate;
  let year = Number(query.year) || nowParts.year;
  let month = Number(query.month) || nowParts.month;

  if (query.startDate && query.endDate) {
    startDate = parseDateBoundaryToUtc(query.startDate, 'start', timezone);
    endDate = parseDateBoundaryToUtc(query.endDate, 'end', timezone);
    if (!startDate || !endDate || endDate < startDate) {
      throw new BadRequestError('Invalid custom date range');
    }
  } else {
    if (query.preset === 'previous_month') {
      month = nowParts.month - 1;
      if (month < 1) {
        month = 12;
        year = nowParts.year - 1;
      }
    } else if (query.preset === 'current_month') {
      year = nowParts.year;
      month = nowParts.month;
    }
    const bounds = getMonthDateBoundsUtc(year, month, timezone);
    startDate = bounds.startDate;
    endDate = bounds.endDate;
  }

  const report = await computePeriodReport(userId, startDate, endDate);
  return {
    year,
    month,
    timezone,
    ...report,
  };
}

export async function getYearlyReport(userId, query = {}) {
  const timezone = query.timezone || 'Asia/Kolkata';
  const nowParts = getZonedDateParts(new Date(), timezone);
  const year = Number(query.year) || nowParts.year;

  const { startDate, endDate } = getYearDateBoundsUtc(year, timezone);
  const summary = await computePeriodReport(userId, startDate, endDate);

  const months = await Promise.all(
    Array.from({ length: 12 }, async (_, idx) => {
      const m = idx + 1;
      const bounds = getMonthDateBoundsUtc(year, m, timezone);
      const report = await computePeriodReport(userId, bounds.startDate, bounds.endDate);
      return {
        month: m,
        ...report,
      };
    })
  );

  return {
    year,
    timezone,
    ...summary,
    months,
  };
}

export async function listPartnerNotifications(userId, query = {}) {
  const limitNum = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const [items, unreadCount] = await Promise.all([
    PartnerNotification.find({ userId }).sort({ createdAt: -1 }).limit(limitNum),
    PartnerNotification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    items: items.map((n) => n.toJSON()),
    unreadCount,
  };
}

export async function markNotificationsRead(userId, notificationId = null) {
  const now = new Date();
  if (notificationId) {
    const updated = await PartnerNotification.findOneAndUpdate(
      { _id: notificationId, userId },
      { $set: { isRead: true, readAt: now } },
      { new: true }
    );
    if (!updated) {
      throw new NotFoundError('Notification not found');
    }
    return updated.toJSON();
  }

  await PartnerNotification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true, readAt: now } }
  );
  return { markedAllRead: true };
}
