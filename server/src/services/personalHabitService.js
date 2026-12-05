import mongoose from 'mongoose';
import { PartnerConnection } from '../models/PartnerConnection.js';
import { PartnerNotification } from '../models/PartnerNotification.js';
import { PersonalHabitRecord } from '../models/PersonalHabitRecord.js';
import { User } from '../models/User.js';
import { emitUserEvent, PARTNER_MONEY_EVENTS } from '../socket/socketServer.js';
import { ForbiddenError, NotFoundError } from '../utils/AppError.js';
import { parseDateBoundaryToUtc } from '../utils/dateTz.js';
import { decryptText, encryptText } from '../utils/intimacyCrypto.js';

function safeDecryptHabitNotes(payload) {
  if (!payload) return null;
  try {
    return decryptText(payload) || null;
  } catch (err) {
    console.warn('[HABITS] Failed to decrypt notes:', err?.message || 'Decryption error');
    return null;
  }
}

function toObjectId(id) {
  return new mongoose.Types.ObjectId(String(id));
}

async function getActivePartnerInfo(userId) {
  const uid = toObjectId(userId);
  const connection = await PartnerConnection.findOne({ userIds: uid, status: 'active' }).lean();
  if (!connection) return { partnerId: null, partner: null };

  const partnerObjId = connection.userIds.find((id) => String(id) !== String(userId));
  if (!partnerObjId) return { partnerId: null, partner: null };

  const partner = await User.findById(partnerObjId).select('_id name email').lean();
  return {
    partnerId: partner?._id || null,
    partner: partner
      ? { id: String(partner._id), name: partner.name, email: partner.email }
      : null,
  };
}

function serializeRecord(doc, currentUserId, userMap) {
  const ownerIdStr = String(doc.ownerId);
  const isOwner = ownerIdStr === String(currentUserId);
  const owner = userMap.get(ownerIdStr);

  return {
    id: String(doc._id),
    ownerId: ownerIdStr,
    ownerName: owner?.name || (isOwner ? 'You' : 'Partner'),
    isOwner,
    partnerId: doc.partnerId ? String(doc.partnerId) : null,
    visibility: doc.visibility,
    recordDate: doc.recordDate,
    hasTime: Boolean(doc.hasTime),
    timeOfDay: doc.timeOfDay,
    mood: doc.mood,
    satisfactionRating: doc.satisfactionRating,
    durationMinutes: doc.durationMinutes ?? null,
    usedItems: Array.isArray(doc.usedItems) ? doc.usedItems : [],
    notes: safeDecryptHabitNotes(doc.notesEncrypted),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function buildScopeQuery(userId, partnerId, scope = 'all') {
  const uid = toObjectId(userId);

  if (scope === 'mine' || !partnerId) {
    return { ownerId: uid };
  }

  const pid = toObjectId(partnerId);
  if (scope === 'partner') {
    return { ownerId: pid, visibility: 'shared' };
  }

  return {
    $or: [{ ownerId: uid }, { ownerId: pid, visibility: 'shared' }],
  };
}

function resolveDateRange(period, startDate, endDate) {
  const now = new Date();
  if (period === 'all_time') return null;

  if (period === 'custom' && startDate && endDate) {
    const start = parseDateBoundaryToUtc(startDate, 'start', 'Asia/Kolkata') || new Date(startDate);
    const end = parseDateBoundaryToUtc(endDate, 'end', 'Asia/Kolkata') || new Date(endDate);
    return { start, end };
  }

  if (period === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { start, end };
  }

  if (period === 'last_3_months') {
    const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    return { start, end: now };
  }

  if (period === 'this_year') {
    const start = new Date(now.getFullYear(), 0, 1);
    return { start, end: now };
  }

  // Default: this_month
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return { start, end: now };
}

export async function createRecord(userId, payload) {
  const { partnerId } = await getActivePartnerInfo(userId);
  const visibility = payload.visibility || 'shared';

  const doc = await PersonalHabitRecord.create({
    ownerId: toObjectId(userId),
    partnerId: visibility === 'shared' && partnerId ? partnerId : null,
    visibility,
    recordDate: new Date(payload.recordDate),
    hasTime: Boolean(payload.hasTime),
    timeOfDay: payload.timeOfDay || 'night',
    mood: payload.mood || 'relaxed',
    satisfactionRating: payload.satisfactionRating ?? 4,
    durationMinutes: payload.durationMinutes ?? null,
    usedItems: Array.isArray(payload.usedItems) ? payload.usedItems : [],
    notesEncrypted: payload.notes ? encryptText(payload.notes) : null,
  });

  if (visibility === 'shared' && partnerId) {
    try {
      const actor = await User.findById(userId).select('name').lean();
      const actorName = actor?.name || 'Your partner';
      const notif = await PartnerNotification.create({
        userId: partnerId,
        actorId: toObjectId(userId),
        type: 'HABIT_SHARED',
        title: 'New Personal Habit Log 🔥',
        message: `${actorName} logged a shared solo session.`,
      });
      emitUserEvent(String(partnerId), PARTNER_MONEY_EVENTS.NOTIFICATION, {
        entityId: String(notif._id),
        action: 'CREATED',
        actorId: String(userId),
        data: {
          notification: {
            id: String(notif._id),
            type: notif.type,
            title: notif.title,
            message: notif.message,
            amountPaise: 0,
            isRead: false,
            createdAt: notif.createdAt,
          },
        },
      });
    } catch {
      // ignore notification errors so record creation still succeeds
    }
  }

  const users = await User.find({ _id: toObjectId(userId) }).select('_id name').lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  return serializeRecord(doc, userId, userMap);
}

export async function listRecords(userId, query = {}) {
  const { partnerId, partner } = await getActivePartnerInfo(userId);
  const {
    page = 1,
    limit = 20,
    scope = 'all',
    mood,
    timeOfDay,
    month,
    year,
    startDate,
    endDate,
    search,
  } = query;

  const filter = buildScopeQuery(userId, partnerId, scope);
  if (mood) filter.mood = mood;
  if (timeOfDay) filter.timeOfDay = timeOfDay;

  if (month && year) {
    const monthStr = String(month).padStart(2, '0');
    const lastDay = new Date(year, month, 0).getDate();
    const startStr = `${year}-${monthStr}-01`;
    const endStr = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`;
    filter.recordDate = {
      $gte: parseDateBoundaryToUtc(startStr, 'start', 'Asia/Kolkata'),
      $lte: parseDateBoundaryToUtc(endStr, 'end', 'Asia/Kolkata'),
    };
  } else if (year) {
    filter.recordDate = {
      $gte: parseDateBoundaryToUtc(`${year}-01-01`, 'start', 'Asia/Kolkata'),
      $lte: parseDateBoundaryToUtc(`${year}-12-31`, 'end', 'Asia/Kolkata'),
    };
  } else if (startDate || endDate) {
    filter.recordDate = {};
    if (startDate) {
      filter.recordDate.$gte =
        parseDateBoundaryToUtc(startDate, 'start', 'Asia/Kolkata') || new Date(startDate);
    }
    if (endDate) {
      filter.recordDate.$lte =
        parseDateBoundaryToUtc(endDate, 'end', 'Asia/Kolkata') || new Date(endDate);
    }
  }

  const docs = await PersonalHabitRecord.find(filter).sort({ recordDate: -1, createdAt: -1 }).lean();

  const userIds = Array.from(new Set(docs.map((d) => String(d.ownerId)))).map(toObjectId);
  const users = await User.find({ _id: { $in: userIds } }).select('_id name').lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  let serialized = docs.map((d) => serializeRecord(d, userId, userMap));

  if (search) {
    const q = search.toLowerCase();
    serialized = serialized.filter(
      (item) =>
        item.mood?.toLowerCase().includes(q) ||
        item.timeOfDay?.toLowerCase().includes(q) ||
        item.ownerName?.toLowerCase().includes(q) ||
        item.notes?.toLowerCase().includes(q)
    );
  }

  const total = serialized.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * limit;
  const items = serialized.slice(startIdx, startIdx + limit);

  return {
    items,
    partner,
    meta: {
      page: safePage,
      limit,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
}

export async function updateRecord(userId, id, payload) {
  const doc = await PersonalHabitRecord.findById(id);
  if (!doc) {
    throw new NotFoundError('Habit record not found');
  }
  if (String(doc.ownerId) !== String(userId)) {
    throw new ForbiddenError('Only the owner can edit this record');
  }

  if (payload.recordDate !== undefined) doc.recordDate = new Date(payload.recordDate);
  if (payload.hasTime !== undefined) doc.hasTime = Boolean(payload.hasTime);
  if (payload.timeOfDay !== undefined) doc.timeOfDay = payload.timeOfDay;
  if (payload.mood !== undefined) doc.mood = payload.mood;
  if (payload.satisfactionRating !== undefined) doc.satisfactionRating = payload.satisfactionRating;
  if (payload.durationMinutes !== undefined) doc.durationMinutes = payload.durationMinutes;
  if (payload.usedItems !== undefined) {
    doc.usedItems = Array.isArray(payload.usedItems) ? payload.usedItems : [];
  }
  if (payload.notes !== undefined) {
    doc.notesEncrypted = payload.notes ? encryptText(payload.notes) : null;
  }
  if (payload.visibility !== undefined) {
    doc.visibility = payload.visibility;
    if (payload.visibility === 'shared') {
      const { partnerId } = await getActivePartnerInfo(userId);
      doc.partnerId = partnerId || null;
    } else {
      doc.partnerId = null;
    }
  }

  await doc.save();
  const users = await User.find({ _id: doc.ownerId }).select('_id name').lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  return serializeRecord(doc, userId, userMap);
}

export async function deleteRecord(userId, id) {
  const doc = await PersonalHabitRecord.findById(id);
  if (!doc) {
    throw new NotFoundError('Habit record not found');
  }
  if (String(doc.ownerId) !== String(userId)) {
    throw new ForbiddenError('Only the owner can delete this record');
  }

  await doc.deleteOne();
  return { deletedId: String(id) };
}

export async function getStatistics(userId, query = {}) {
  const { partnerId, partner } = await getActivePartnerInfo(userId);
  const { period = 'this_month', scope = 'all', startDate, endDate } = query;

  const filter = buildScopeQuery(userId, partnerId, scope);
  const range = resolveDateRange(period, startDate, endDate);
  if (range) {
    filter.recordDate = { $gte: range.start, $lte: range.end };
  }

  const docs = await PersonalHabitRecord.find(filter).sort({ recordDate: -1 }).lean();

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  let mineCount = 0;
  let partnerCount = 0;
  let ratingSum = 0;
  let ratingCount = 0;
  let durationSum = 0;
  let durationCount = 0;
  let last7DaysCount = 0;
  let thisMonthCount = 0;

  const moodCounts = {};
  const timeOfDayCounts = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  const monthlyMap = new Map();

  for (const d of docs) {
    const isMine = String(d.ownerId) === String(userId);
    if (isMine) mineCount += 1;
    else partnerCount += 1;

    if (typeof d.satisfactionRating === 'number') {
      ratingSum += d.satisfactionRating;
      ratingCount += 1;
    }
    if (typeof d.durationMinutes === 'number') {
      durationSum += d.durationMinutes;
      durationCount += 1;
    }

    const dt = new Date(d.recordDate);
    if (dt >= weekAgo) last7DaysCount += 1;
    if (dt >= monthStart) thisMonthCount += 1;

    if (d.mood) {
      moodCounts[d.mood] = (moodCounts[d.mood] || 0) + 1;
    }
    if (d.timeOfDay && d.timeOfDay in timeOfDayCounts) {
      timeOfDayCounts[d.timeOfDay] += 1;
    }

    const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (!monthlyMap.has(ym)) {
      monthlyMap.set(ym, { month: ym, mine: 0, partner: 0, total: 0 });
    }
    const entry = monthlyMap.get(ym);
    if (isMine) entry.mine += 1;
    else entry.partner += 1;
    entry.total += 1;
  }

  const byMood = Object.entries(moodCounts)
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count);

  const byTimeOfDay = Object.entries(timeOfDayCounts).map(([timeOfDay, count]) => ({
    timeOfDay,
    count,
  }));

  const monthlyTrend = Array.from(monthlyMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  return {
    hasPartner: Boolean(partnerId),
    partner,
    summary: {
      totalCount: docs.length,
      mineCount,
      partnerCount,
      last7DaysCount,
      thisMonthCount,
      avgSatisfaction: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0,
      avgDurationMinutes: durationCount > 0 ? Math.round(durationSum / durationCount) : 0,
    },
    byMood,
    byTimeOfDay,
    monthlyTrend,
  };
}
