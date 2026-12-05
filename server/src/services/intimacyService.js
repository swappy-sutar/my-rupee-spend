import mongoose from 'mongoose';
import { IntimacyAuditLog } from '../models/IntimacyAuditLog.js';
import { IntimacyConsent } from '../models/IntimacyConsent.js';
import { IntimacyRecord } from '../models/IntimacyRecord.js';
import { PartnerConnection } from '../models/PartnerConnection.js';
import { PartnerNotification } from '../models/PartnerNotification.js';
import { User } from '../models/User.js';
import {
  emitIntimacyEvent,
  emitUserEvent,
  INTIMACY_EVENTS,
  PARTNER_MONEY_EVENTS,
} from '../socket/socketServer.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/AppError.js';
import {
  decryptStringArray,
  decryptText,
  encryptStringArray,
  encryptText,
} from '../utils/intimacyCrypto.js';

function makePairKey(userA, userB) {
  return [String(userA), String(userB)].sort().join(':');
}

function toObjectId(id) {
  return new mongoose.Types.ObjectId(String(id));
}

function safeDecryptText(payload, fieldName = 'field') {
  if (!payload) return '';
  try {
    return decryptText(payload);
  } catch (err) {
    console.warn(`[INTIMACY] Failed to decrypt ${fieldName}:`, err?.message || 'Decryption error');
    return '';
  }
}

async function getActivePartnerConnections(userId) {
  const uid = toObjectId(userId);
  return PartnerConnection.find({ userIds: uid, status: 'active' }).lean();
}

async function verifyActivePartner(userId, partnerId) {
  const pairKey = makePairKey(userId, partnerId);
  const connection = await PartnerConnection.findOne({ pairKey, status: 'active' }).lean();
  if (!connection) {
    throw new ForbiddenError('Selected partner is not an active connected partner');
  }
  return { pairKey, connection };
}

async function getConsentPairStatus(pairKey) {
  const consent = await IntimacyConsent.findOne({ pairKey }).lean();
  const bothEnabled =
    Boolean(consent) &&
    Array.isArray(consent.consents) &&
    consent.consents.length === 2 &&
    consent.consents.every((c) => c.enabled === true);
  return { consent, bothEnabled };
}

async function getConsentedPartnerIds(userId) {
  const connections = await getActivePartnerConnections(userId);
  if (connections.length === 0) return [];

  const pairKeys = connections.map((c) => c.pairKey);
  const consents = await IntimacyConsent.find({ pairKey: { $in: pairKeys } }).lean();
  const consentByPair = new Map(consents.map((c) => [c.pairKey, c]));

  const allowedPartnerIds = [];
  for (const conn of connections) {
    const consent = consentByPair.get(conn.pairKey);
    const bothEnabled =
      Boolean(consent) &&
      Array.isArray(consent.consents) &&
      consent.consents.length === 2 &&
      consent.consents.every((entry) => entry.enabled === true);
    if (bothEnabled) {
      const partnerObjId = conn.userIds.find((id) => String(id) !== String(userId));
      if (partnerObjId) {
        allowedPartnerIds.push(partnerObjId);
      }
    }
  }
  return allowedPartnerIds;
}

async function buildAuthorizedQuery(userId) {
  const uid = toObjectId(userId);
  const consentedPartnerIds = await getConsentedPartnerIds(userId);

  if (consentedPartnerIds.length === 0) {
    return { ownerId: uid };
  }

  return {
    $or: [
      { ownerId: uid },
      {
        ownerId: { $in: consentedPartnerIds },
        partnerId: uid,
        visibility: 'shared',
      },
    ],
  };
}

function serializeRecord(doc, currentUserId, partnerMap = new Map()) {
  const ownerIdStr = String(doc.ownerId?._id || doc.ownerId);
  const partnerIdStr = doc.partnerId ? String(doc.partnerId?._id || doc.partnerId) : null;
  const isOwner = ownerIdStr === String(currentUserId);

  const ownerInfo = partnerMap.get(ownerIdStr) || null;
  const partnerInfo = partnerIdStr ? partnerMap.get(partnerIdStr) || null : null;

  return {
    id: String(doc._id || doc.id),
    ownerId: ownerIdStr,
    partnerId: partnerIdStr,
    owner: ownerInfo,
    partner: partnerInfo,
    isOwner,
    recordDate: doc.recordDate,
    endDate: doc.endDate || null,
    hasTime: Boolean(doc.hasTime),
    dailyRounds: Array.isArray(doc.dailyRounds) ? doc.dailyRounds : [],
    locationType: doc.locationType || null,
    locationLabel: safeDecryptText(doc.locationLabelEncrypted, 'locationLabel'),
    roundsCount: doc.roundsCount ?? null,
    protectionMethods: Array.isArray(doc.protectionMethods) ? doc.protectionMethods : [],
    productsUsed: Array.isArray(doc.productsUsed) ? doc.productsUsed : [],
    customProducts: decryptStringArray(doc.customProductsEncrypted),
    notes: safeDecryptText(doc.notesEncrypted, 'notes'),
    experienceRating: doc.experienceRating ?? null,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    visibility: doc.visibility || 'private',
    sharingConsent: doc.sharingConsent || { sharedAt: null, revokedAt: null },
    partnerReview:
      doc.partnerReview && (doc.partnerReview.rating || doc.partnerReview.noteEncrypted)
        ? {
            rating: doc.partnerReview.rating ?? null,
            note: safeDecryptText(doc.partnerReview.noteEncrypted, 'partnerReviewNote'),
            reviewedAt: doc.partnerReview.reviewedAt || null,
          }
        : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function loadUserSummaryMap(records) {
  const idSet = new Set();
  for (const r of records) {
    if (r.ownerId) idSet.add(String(r.ownerId));
    if (r.partnerId) idSet.add(String(r.partnerId));
  }
  if (idSet.size === 0) return new Map();

  const users = await User.find({ _id: { $in: Array.from(idSet) } })
    .select('name email avatarUrl')
    .lean();

  const map = new Map();
  for (const u of users) {
    map.set(String(u._id), {
      id: String(u._id),
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl || null,
    });
  }
  return map;
}

async function writeAuditLog({ actorId, pairKey = null, recordId = null, action }) {
  await IntimacyAuditLog.create({
    actorId: toObjectId(actorId),
    pairKey,
    recordId: recordId ? toObjectId(recordId) : null,
    action,
  });
}

async function authorizeRecordRead(record, userId) {
  if (!record) {
    throw new NotFoundError('Intimacy record not found');
  }
  const uid = String(userId);
  if (String(record.ownerId) === uid) {
    return { isOwner: true };
  }

  if (record.visibility !== 'shared' || String(record.partnerId) !== uid) {
    throw new ForbiddenError('You do not have permission to access this private record');
  }

  const pairKey = makePairKey(record.ownerId, uid);
  const connection = await PartnerConnection.findOne({ pairKey, status: 'active' }).lean();
  if (!connection) {
    throw new ForbiddenError('Partner connection is not active');
  }

  const { bothEnabled } = await getConsentPairStatus(pairKey);
  if (!bothEnabled) {
    throw new ForbiddenError('Mutual partner consent is required to view shared records');
  }

  return { isOwner: false };
}

function resolveDateRange({ range = 'this_month', startDate, endDate, year, month }) {
  const now = new Date();
  if (month && year) {
    const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
    return { start, end };
  }
  if (year && !month && range === 'this_month') {
    const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
    return { start, end };
  }
  if (startDate || endDate) {
    return {
      start: startDate ? new Date(startDate) : null,
      end: endDate ? new Date(endDate) : null,
    };
  }

  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();

  switch (range) {
    case 'last_month': {
      const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
      return { start, end };
    }
    case 'last_3_months': {
      const start = new Date(Date.UTC(y, m - 2, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
      return { start, end };
    }
    case 'this_year': {
      const start = new Date(Date.UTC(y, 0, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999));
      return { start, end };
    }
    case 'all':
      return { start: null, end: null };
    case 'this_month':
    default: {
      const start = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
      return { start, end };
    }
  }
}

export async function createRecord(userId, payload) {
  let partnerId = payload.partnerId ? toObjectId(payload.partnerId) : null;
  let pairKey = null;

  if (partnerId) {
    if (String(partnerId) === String(userId)) {
      throw new ValidationError('Partner cannot be the same as the record owner');
    }
    const verified = await verifyActivePartner(userId, partnerId);
    pairKey = verified.pairKey;
  }

  const visibility = payload.visibility || 'private';
  if (visibility === 'shared') {
    if (!partnerId) {
      throw new ValidationError('Select a connected partner before sharing a record');
    }
    const { bothEnabled } = await getConsentPairStatus(pairKey);
    if (!bothEnabled) {
      throw new ForbiddenError(
        'Both partners must enable shared intimate records in Privacy Settings before sharing'
      );
    }
  }

  const dailyRounds = Array.isArray(payload.dailyRounds) ? payload.dailyRounds : [];
  const computedRounds =
    dailyRounds.length > 0
      ? dailyRounds.reduce((sum, item) => sum + Number(item.rounds || 0), 0)
      : payload.roundsCount ?? null;

  const doc = await IntimacyRecord.create({
    ownerId: toObjectId(userId),
    partnerId,
    recordDate: new Date(payload.recordDate),
    endDate: payload.endDate ? new Date(payload.endDate) : null,
    hasTime: Boolean(payload.hasTime),
    dailyRounds,
    locationType: payload.locationType || null,
    locationLabelEncrypted: encryptText(payload.locationLabel),
    roundsCount: computedRounds,
    protectionMethods: payload.protectionMethods || [],
    productsUsed: payload.productsUsed || [],
    customProductsEncrypted: encryptStringArray(payload.customProducts),
    notesEncrypted: encryptText(payload.notes),
    experienceRating: payload.experienceRating ?? null,
    tags: (payload.tags || []).map((t) => t.trim()).filter(Boolean),
    visibility,
    sharingConsent: {
      sharedAt: visibility === 'shared' ? new Date() : null,
      revokedAt: null,
    },
  });

  await writeAuditLog({
    actorId: userId,
    pairKey,
    recordId: doc._id,
    action: visibility === 'shared' ? 'SHARE_ENABLED' : 'CREATE_RECORD',
  });

  if (visibility === 'shared' && partnerId) {
    emitIntimacyEvent(partnerId, INTIMACY_EVENTS.RECORD_CREATED, {
      recordId: doc._id,
      action: 'CREATED',
      visibility: 'shared',
      actorId: userId,
    });

    if (PartnerNotification.db?.readyState === 1) {
      try {
        const actor = await User.findById(userId).select('name').lean();
        const actorName = actor?.name || 'Your partner';
        const notif = await PartnerNotification.create({
          userId: partnerId,
          actorId: userId,
          type: 'INTIMACY_SHARED',
          title: 'New Shared Moment',
          message: `${actorName} shared a special moment with you.`,
          amountPaise: 0,
        });
        emitUserEvent(partnerId, PARTNER_MONEY_EVENTS.NOTIFICATION, {
          entityId: notif._id,
          action: 'NOTIFICATION',
          data: { notification: notif.toJSON() },
        });
      } catch {
        // Non-fatal: real-time intimacy event was already emitted
      }
    }
  }

  const plain = doc.toObject();
  const userMap = await loadUserSummaryMap([plain]);
  return serializeRecord(plain, userId, userMap);
}

export async function listRecords(userId, query) {
  const {
    page = 1,
    limit = 20,
    search,
    month,
    year,
    startDate,
    endDate,
    locationType,
    protectionMethod,
    visibility,
  } = query;

  const baseAuthFilter = await buildAuthorizedQuery(userId);
  const andConditions = [baseAuthFilter];

  if (month && year) {
    const { start, end } = resolveDateRange({ month, year });
    andConditions.push({ recordDate: { $gte: start, $lte: end } });
  } else if (year) {
    const { start, end } = resolveDateRange({ year });
    andConditions.push({ recordDate: { $gte: start, $lte: end } });
  } else if (startDate || endDate) {
    const dateCond = {};
    if (startDate) dateCond.$gte = new Date(startDate);
    if (endDate) dateCond.$lte = new Date(endDate);
    andConditions.push({ recordDate: dateCond });
  }

  if (locationType) {
    andConditions.push({ locationType });
  }
  if (protectionMethod) {
    andConditions.push({ protectionMethods: protectionMethod });
  }
  if (visibility) {
    andConditions.push({ visibility });
  }

  const mongoFilter = andConditions.length === 1 ? baseAuthFilter : { $and: andConditions };

  const docs = await IntimacyRecord.find(mongoFilter).sort({ recordDate: -1, createdAt: -1 }).lean();
  const userMap = await loadUserSummaryMap(docs);
  let serialized = docs.map((d) => serializeRecord(d, userId, userMap));

  if (search && search.trim()) {
    const needle = search.trim().toLowerCase();
    serialized = serialized.filter((item) => {
      const haystack = [
        item.locationLabel,
        item.locationType,
        item.notes,
        item.partner?.name,
        ...(item.tags || []),
        ...(item.customProducts || []),
        ...(item.productsUsed || []),
        ...(item.protectionMethods || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }

  const total = serialized.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const skip = (safePage - 1) * limit;
  const items = serialized.slice(skip, skip + limit);

  return {
    items,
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

export async function getRecordById(userId, recordId) {
  const doc = await IntimacyRecord.findById(recordId).lean();
  await authorizeRecordRead(doc, userId);
  const userMap = await loadUserSummaryMap([doc]);
  return serializeRecord(doc, userId, userMap);
}

export async function updateRecord(userId, recordId, payload) {
  const doc = await IntimacyRecord.findById(recordId);
  if (!doc) {
    throw new NotFoundError('Intimacy record not found');
  }
  if (String(doc.ownerId) !== String(userId)) {
    throw new ForbiddenError('Only the record owner can edit this record');
  }

  let partnerId = doc.partnerId;
  if (payload.partnerId !== undefined) {
    if (payload.partnerId === null) {
      partnerId = null;
    } else {
      if (String(payload.partnerId) === String(userId)) {
        throw new ValidationError('Partner cannot be the same as the record owner');
      }
      await verifyActivePartner(userId, payload.partnerId);
      partnerId = toObjectId(payload.partnerId);
    }
    doc.partnerId = partnerId;
  }

  const nextVisibility = payload.visibility ?? doc.visibility;
  if (nextVisibility === 'shared') {
    if (!doc.partnerId) {
      throw new ValidationError('Select a connected partner before sharing a record');
    }
    const pairKey = makePairKey(userId, doc.partnerId);
    const { bothEnabled } = await getConsentPairStatus(pairKey);
    if (!bothEnabled) {
      throw new ForbiddenError(
        'Both partners must enable shared intimate records in Privacy Settings before sharing'
      );
    }
  }

  const wasShared = doc.visibility === 'shared';
  const previousPartnerId = doc.partnerId ? String(doc.partnerId) : null;

  if (payload.recordDate !== undefined) doc.recordDate = new Date(payload.recordDate);
  if (payload.endDate !== undefined) {
    doc.endDate = payload.endDate ? new Date(payload.endDate) : null;
  }
  if (payload.hasTime !== undefined) doc.hasTime = Boolean(payload.hasTime);
  if (payload.dailyRounds !== undefined) {
    doc.dailyRounds = payload.dailyRounds;
    if (payload.dailyRounds.length > 0) {
      doc.roundsCount = payload.dailyRounds.reduce((sum, item) => sum + Number(item.rounds || 0), 0);
    }
  }
  if (payload.locationType !== undefined) doc.locationType = payload.locationType;
  if (payload.locationLabel !== undefined) {
    doc.locationLabelEncrypted = encryptText(payload.locationLabel);
  }
  if (payload.roundsCount !== undefined && !(payload.dailyRounds?.length > 0)) {
    doc.roundsCount = payload.roundsCount;
  }
  if (payload.protectionMethods !== undefined) doc.protectionMethods = payload.protectionMethods;
  if (payload.productsUsed !== undefined) doc.productsUsed = payload.productsUsed;
  if (payload.customProducts !== undefined) {
    doc.customProductsEncrypted = encryptStringArray(payload.customProducts);
  }
  if (payload.notes !== undefined) doc.notesEncrypted = encryptText(payload.notes);
  if (payload.experienceRating !== undefined) doc.experienceRating = payload.experienceRating;
  if (payload.tags !== undefined) {
    doc.tags = payload.tags.map((t) => t.trim()).filter(Boolean);
  }

  if (payload.visibility !== undefined) {
    doc.visibility = payload.visibility;
    if (payload.visibility === 'shared' && !wasShared) {
      doc.sharingConsent = { sharedAt: new Date(), revokedAt: null };
    } else if (payload.visibility === 'private' && wasShared) {
      doc.sharingConsent = {
        sharedAt: doc.sharingConsent?.sharedAt || null,
        revokedAt: new Date(),
      };
    }
  }

  await doc.save();

  await writeAuditLog({
    actorId: userId,
    pairKey: doc.partnerId ? makePairKey(userId, doc.partnerId) : null,
    recordId: doc._id,
    action: 'UPDATE_RECORD',
  });

  if (doc.visibility === 'shared' && doc.partnerId) {
    emitIntimacyEvent(doc.partnerId, INTIMACY_EVENTS.RECORD_UPDATED, {
      recordId: doc._id,
      action: 'UPDATED',
      visibility: 'shared',
      actorId: userId,
    });
  } else if (wasShared && doc.visibility === 'private' && previousPartnerId) {
    emitIntimacyEvent(previousPartnerId, INTIMACY_EVENTS.SHARING_REVOKED, {
      recordId: doc._id,
      action: 'REVOKED',
      visibility: 'private',
      actorId: userId,
    });
  }

  const plain = doc.toObject();
  const userMap = await loadUserSummaryMap([plain]);
  return serializeRecord(plain, userId, userMap);
}

export async function toggleRecordSharing(userId, recordId, { visibility, partnerId }) {
  const doc = await IntimacyRecord.findById(recordId);
  if (!doc) {
    throw new NotFoundError('Intimacy record not found');
  }
  if (String(doc.ownerId) !== String(userId)) {
    throw new ForbiddenError('Only the record owner can change sharing settings');
  }

  const targetPartnerId = partnerId || doc.partnerId;
  if (visibility === 'shared') {
    if (!targetPartnerId) {
      throw new ValidationError('Select a connected partner before sharing a record');
    }
    const { pairKey } = await verifyActivePartner(userId, targetPartnerId);
    const { bothEnabled } = await getConsentPairStatus(pairKey);
    if (!bothEnabled) {
      throw new ForbiddenError(
        'Both partners must enable shared intimate records in Privacy Settings before sharing'
      );
    }
    doc.partnerId = toObjectId(targetPartnerId);
    doc.visibility = 'shared';
    doc.sharingConsent = { sharedAt: new Date(), revokedAt: null };
    await doc.save();

    await writeAuditLog({
      actorId: userId,
      pairKey,
      recordId: doc._id,
      action: 'SHARE_ENABLED',
    });

    emitIntimacyEvent(doc.partnerId, INTIMACY_EVENTS.RECORD_UPDATED, {
      recordId: doc._id,
      action: 'SHARED',
      visibility: 'shared',
      actorId: userId,
    });
  } else {
    const prevPartnerId = doc.partnerId ? String(doc.partnerId) : null;
    const pairKey = prevPartnerId ? makePairKey(userId, prevPartnerId) : null;
    doc.visibility = 'private';
    doc.sharingConsent = {
      sharedAt: doc.sharingConsent?.sharedAt || null,
      revokedAt: new Date(),
    };
    await doc.save();

    await writeAuditLog({
      actorId: userId,
      pairKey,
      recordId: doc._id,
      action: 'SHARE_REVOKED',
    });

    if (prevPartnerId) {
      emitIntimacyEvent(prevPartnerId, INTIMACY_EVENTS.SHARING_REVOKED, {
        recordId: doc._id,
        action: 'REVOKED',
        visibility: 'private',
        actorId: userId,
      });
    }
  }

  const plain = doc.toObject();
  const userMap = await loadUserSummaryMap([plain]);
  return serializeRecord(plain, userId, userMap);
}

export async function deleteRecord(userId, recordId) {
  const doc = await IntimacyRecord.findById(recordId);
  if (!doc) {
    throw new NotFoundError('Intimacy record not found');
  }
  if (String(doc.ownerId) !== String(userId)) {
    throw new ForbiddenError('Only the record owner can delete this record');
  }

  const wasShared = doc.visibility === 'shared';
  const partnerId = doc.partnerId ? String(doc.partnerId) : null;
  const pairKey = partnerId ? makePairKey(userId, partnerId) : null;

  await doc.deleteOne();

  await writeAuditLog({
    actorId: userId,
    pairKey,
    recordId: doc._id,
    action: 'DELETE_RECORD',
  });

  if (wasShared && partnerId) {
    emitIntimacyEvent(partnerId, INTIMACY_EVENTS.RECORD_DELETED, {
      recordId: doc._id,
      action: 'DELETED',
      visibility: 'shared',
      actorId: userId,
    });
  }

  return { deletedId: String(recordId) };
}

export async function getCalendar(userId, { month, year }) {
  const baseAuthFilter = await buildAuthorizedQuery(userId);
  const { start, end } = resolveDateRange({ month, year });

  const docs = await IntimacyRecord.find({
    $and: [baseAuthFilter, { recordDate: { $gte: start, $lte: end } }],
  })
    .select('recordDate endDate dailyRounds visibility ownerId')
    .lean();

  // Never reveal intimate notes, locations, or details on the calendar
  const ymPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const byDate = new Map();
  const markDate = (dateKey, isShared) => {
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, { date: dateKey, count: 0, hasShared: false });
    }
    const entry = byDate.get(dateKey);
    entry.count += 1;
    if (isShared) entry.hasShared = true;
  };

  for (const doc of docs) {
    const isShared = doc.visibility === 'shared';
    if (Array.isArray(doc.dailyRounds) && doc.dailyRounds.length > 0) {
      for (const dr of doc.dailyRounds) {
        if (dr.date?.startsWith(ymPrefix)) {
          markDate(dr.date, isShared);
        }
      }
    } else {
      const dateKey = new Date(doc.recordDate).toISOString().slice(0, 10);
      markDate(dateKey, isShared);
    }
  }

  return {
    month,
    year,
    days: Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export async function getStatistics(userId, query) {
  const baseAuthFilter =
    query.scope === 'all'
      ? await buildAuthorizedQuery(userId)
      : { ownerId: toObjectId(userId) };
  const { start, end } = resolveDateRange(query);

  const mongoFilter =
    start && end
      ? { $and: [baseAuthFilter, { recordDate: { $gte: start, $lte: end } }] }
      : baseAuthFilter;

  const docs = await IntimacyRecord.find(mongoFilter)
    .select('recordDate dailyRounds roundsCount protectionMethods locationType tags experienceRating visibility')
    .sort({ recordDate: 1 })
    .lean();

  const byMonthMap = new Map();
  const byYearMap = new Map();
  const roundsMap = new Map();
  const protectionMap = new Map([
    ['condom', 0],
    ['other_contraception', 0],
    ['no_protection', 0],
    ['not_recorded', 0],
    ['other', 0],
  ]);
  const locationMap = new Map();
  const moodMap = new Map();
  const roundsByDayMap = new Map();
  const ratingMap = new Map([
    ['1', 0],
    ['2', 0],
    ['3', 0],
    ['4', 0],
    ['5', 0],
  ]);
  let ratingSum = 0;
  let ratingCount = 0;

  for (const doc of docs) {
    const d = new Date(doc.recordDate);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const ymKey = `${y}-${String(m).padStart(2, '0')}`;

    byMonthMap.set(ymKey, (byMonthMap.get(ymKey) || 0) + 1);
    byYearMap.set(y, (byYearMap.get(y) || 0) + 1);

    const roundsKey = doc.roundsCount ? String(doc.roundsCount) : 'not_recorded';
    roundsMap.set(roundsKey, (roundsMap.get(roundsKey) || 0) + 1);

    if (Array.isArray(doc.dailyRounds) && doc.dailyRounds.length > 0) {
      for (const dr of doc.dailyRounds) {
        if (dr.date && Number(dr.rounds) > 0) {
          roundsByDayMap.set(
            dr.date,
            (roundsByDayMap.get(dr.date) || 0) + Number(dr.rounds)
          );
        }
      }
    } else if (doc.roundsCount && Number(doc.roundsCount) > 0) {
      const dayKey = d.toISOString().slice(0, 10);
      roundsByDayMap.set(dayKey, (roundsByDayMap.get(dayKey) || 0) + Number(doc.roundsCount));
    }

    // Explicitly separate missing/not_recorded from explicit no_protection
    const methods = Array.isArray(doc.protectionMethods) ? doc.protectionMethods : [];
    if (methods.length === 0) {
      protectionMap.set('not_recorded', (protectionMap.get('not_recorded') || 0) + 1);
    } else {
      for (const method of methods) {
        protectionMap.set(method, (protectionMap.get(method) || 0) + 1);
      }
    }

    const locKey = doc.locationType || 'not_recorded';
    locationMap.set(locKey, (locationMap.get(locKey) || 0) + 1);

    if (Array.isArray(doc.tags)) {
      for (const tag of doc.tags) {
        const cleanTag = String(tag || '').trim();
        if (cleanTag) {
          moodMap.set(cleanTag, (moodMap.get(cleanTag) || 0) + 1);
        }
      }
    }

    if (doc.experienceRating && Number.isInteger(doc.experienceRating)) {
      const rKey = String(doc.experienceRating);
      ratingMap.set(rKey, (ratingMap.get(rKey) || 0) + 1);
      ratingSum += doc.experienceRating;
      ratingCount += 1;
    }
  }

  const totalRecords = docs.length;
  const activeMonths = byMonthMap.size;
  const averagePerMonth = activeMonths > 0 ? Number((totalRecords / activeMonths).toFixed(2)) : 0;
  const averageRating = ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : null;

  let mostRoundsInOneDay = { count: 0, date: null };
  for (const [dayKey, dayRounds] of roundsByDayMap.entries()) {
    if (dayRounds > mostRoundsInOneDay.count) {
      mostRoundsInOneDay = { count: dayRounds, date: dayKey };
    }
  }

  return {
    totalRecords,
    averagePerMonth,
    averageRating,
    mostRoundsInOneDay,
    totalByMonth: Array.from(byMonthMap.entries()).map(([monthKey, count]) => ({
      month: monthKey,
      count,
    })),
    totalByYear: Array.from(byYearMap.entries()).map(([yearVal, count]) => ({
      year: yearVal,
      count,
    })),
    roundsDistribution: Array.from(roundsMap.entries()).map(([rounds, count]) => ({
      rounds,
      count,
    })),
    protectionDistribution: Array.from(protectionMap.entries()).map(([method, count]) => ({
      method,
      count,
    })),
    locationDistribution: Array.from(locationMap.entries()).map(([locationType, count]) => ({
      locationType,
      count,
    })),
    moodDistribution: Array.from(moodMap.entries())
      .map(([mood, count]) => ({ mood, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    experienceRatingDistribution: Array.from(ratingMap.entries()).map(([rating, count]) => ({
      rating: `${rating} ★`,
      count,
    })),
  };
}

export async function getPrivacySettings(userId) {
  const connections = await getActivePartnerConnections(userId);
  const partnerIds = connections
    .map((c) => c.userIds.find((id) => String(id) !== String(userId)))
    .filter(Boolean);

  const [users, consents, auditLogs] = await Promise.all([
    partnerIds.length > 0
      ? User.find({ _id: { $in: partnerIds } }).select('name email avatarUrl').lean()
      : [],
    connections.length > 0
      ? IntimacyConsent.find({ pairKey: { $in: connections.map((c) => c.pairKey) } }).lean()
      : [],
    IntimacyAuditLog.find({ actorId: toObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const userById = new Map(users.map((u) => [String(u._id), u]));
  const consentByPair = new Map(consents.map((c) => [c.pairKey, c]));

  const partners = connections
    .map((conn) => {
      const partnerId = conn.userIds.find((id) => String(id) !== String(userId));
      const partnerUser = partnerId ? userById.get(String(partnerId)) : null;
      if (!partnerUser) return null;

      const consent = consentByPair.get(conn.pairKey);
      const myEntry = consent?.consents?.find((c) => String(c.userId) === String(userId));
      const partnerEntry = consent?.consents?.find((c) => String(c.userId) === String(partnerId));

      return {
        partnerId: String(partnerUser._id),
        name: partnerUser.name,
        email: partnerUser.email,
        avatarUrl: partnerUser.avatarUrl || null,
        myConsentEnabled: Boolean(myEntry?.enabled),
        partnerConsentEnabled: Boolean(partnerEntry?.enabled),
        mutualConsentActive: Boolean(myEntry?.enabled) && Boolean(partnerEntry?.enabled),
        retentionPolicy: consent?.retentionPolicy || 'revoke_access_immediately',
      };
    })
    .filter(Boolean);

  return {
    partners,
    auditLogs: auditLogs.map((log) => ({
      id: String(log._id),
      action: log.action,
      createdAt: log.createdAt,
    })),
  };
}

export async function updateConsent(userId, { partnerId, enabled, retentionPolicy }) {
  if (String(partnerId) === String(userId)) {
    throw new ValidationError('Cannot set consent with yourself');
  }
  const { pairKey } = await verifyActivePartner(userId, partnerId);

  let consent = await IntimacyConsent.findOne({ pairKey });
  if (!consent) {
    const sortedIds = [toObjectId(userId), toObjectId(partnerId)].sort((a, b) =>
      String(a).localeCompare(String(b))
    );
    consent = new IntimacyConsent({
      pairKey,
      userIds: sortedIds,
      consents: sortedIds.map((id) => ({
        userId: id,
        enabled: false,
        enabledAt: null,
        revokedAt: null,
      })),
      retentionPolicy: retentionPolicy || 'revoke_access_immediately',
    });
  }

  if (retentionPolicy) {
    consent.retentionPolicy = retentionPolicy;
  }

  const now = new Date();
  const entry = consent.consents.find((c) => String(c.userId) === String(userId));
  if (entry) {
    entry.enabled = enabled;
    if (enabled) {
      entry.enabledAt = now;
      entry.revokedAt = null;
    } else {
      entry.revokedAt = now;
    }
  }

  await consent.save();

  await writeAuditLog({
    actorId: userId,
    pairKey,
    action: enabled ? 'CONSENT_ENABLED' : 'CONSENT_REVOKED',
  });

  if (!enabled) {
    // Immediately revoke partner access; delete shared records if retentionPolicy requires it
    if (consent.retentionPolicy === 'delete_shared_records') {
      await IntimacyRecord.deleteMany({
        $or: [
          { ownerId: toObjectId(userId), partnerId: toObjectId(partnerId), visibility: 'shared' },
          { ownerId: toObjectId(partnerId), partnerId: toObjectId(userId), visibility: 'shared' },
        ],
      });
    }

    emitIntimacyEvent(partnerId, INTIMACY_EVENTS.SHARING_REVOKED, {
      action: 'CONSENT_REVOKED',
      visibility: 'private',
      actorId: userId,
    });
  }

  return getPrivacySettings(userId);
}

export async function purgeSharedRecords(userId) {
  const uid = toObjectId(userId);
  const sharedDocs = await IntimacyRecord.find({ ownerId: uid, visibility: 'shared' })
    .select('_id partnerId')
    .lean();

  const result = await IntimacyRecord.deleteMany({ ownerId: uid, visibility: 'shared' });

  await writeAuditLog({
    actorId: userId,
    action: 'PURGE_SHARED_RECORDS',
  });

  const partnerIds = Array.from(
    new Set(sharedDocs.map((d) => (d.partnerId ? String(d.partnerId) : null)).filter(Boolean))
  );
  if (partnerIds.length > 0) {
    emitIntimacyEvent(partnerIds, INTIMACY_EVENTS.SHARING_REVOKED, {
      action: 'PURGED',
      visibility: 'private',
      actorId: userId,
    });
  }

  return { deletedCount: result.deletedCount || 0 };
}

export async function deleteAllPersonalRecords(userId) {
  const uid = toObjectId(userId);
  const sharedDocs = await IntimacyRecord.find({ ownerId: uid, visibility: 'shared' })
    .select('partnerId')
    .lean();

  const result = await IntimacyRecord.deleteMany({ ownerId: uid });

  await writeAuditLog({
    actorId: userId,
    action: 'PURGE_SHARED_RECORDS',
  });

  const partnerIds = Array.from(
    new Set(sharedDocs.map((d) => (d.partnerId ? String(d.partnerId) : null)).filter(Boolean))
  );
  if (partnerIds.length > 0) {
    emitIntimacyEvent(partnerIds, INTIMACY_EVENTS.SHARING_REVOKED, {
      action: 'PURGED_ALL',
      visibility: 'private',
      actorId: userId,
    });
  }

  return { deletedCount: result.deletedCount || 0 };
}

export async function submitPartnerReview(userId, recordId, { rating, note }) {
  const doc = await IntimacyRecord.findById(recordId);
  if (!doc) {
    throw new NotFoundError('Intimacy record not found');
  }
  if (doc.visibility !== 'shared' || String(doc.partnerId) !== String(userId)) {
    throw new ForbiddenError('Only the invited partner on a shared record can submit a review');
  }

  const pairKey = makePairKey(doc.ownerId, userId);
  await verifyActivePartner(userId, doc.ownerId);
  const { bothEnabled } = await getConsentPairStatus(pairKey);
  if (!bothEnabled) {
    throw new ForbiddenError('Mutual partner consent is required to review shared records');
  }

  doc.partnerReview = {
    rating: rating ?? doc.partnerReview?.rating ?? null,
    noteEncrypted:
      note !== undefined ? encryptText(note) : doc.partnerReview?.noteEncrypted || null,
    reviewedBy: toObjectId(userId),
    reviewedAt: new Date(),
  };

  await doc.save();

  await writeAuditLog({
    actorId: userId,
    pairKey,
    recordId: doc._id,
    action: 'PARTNER_REVIEW_ADDED',
  });

  emitIntimacyEvent(doc.ownerId, INTIMACY_EVENTS.RECORD_UPDATED, {
    recordId: doc._id,
    action: 'REVIEWED',
    visibility: 'shared',
    actorId: userId,
  });

  const plain = doc.toObject();
  const userMap = await loadUserSummaryMap([plain]);
  return serializeRecord(plain, userId, userMap);
}
