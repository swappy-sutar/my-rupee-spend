import mongoose from 'mongoose';
import { ERROR_CODES } from '../constants/httpStatus.js';
import {
  MENSTRUAL_DISCLAIMER,
  MIN_COMPLETED_CYCLES_FOR_PREDICTION,
} from '../constants/menstrualConstants.js';
import { DailySymptom } from '../models/DailySymptom.js';
import { MenstrualPeriod } from '../models/MenstrualPeriod.js';
import { PartnerConnection } from '../models/PartnerConnection.js';
import { PartnerNotification } from '../models/PartnerNotification.js';
import { User } from '../models/User.js';
import { emitUserEvent, PARTNER_MONEY_EVENTS } from '../socket/socketServer.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../utils/AppError.js';
import {
  decryptSensitiveArray,
  decryptSensitiveText,
  encryptSensitiveArray,
  encryptSensitiveText,
} from '../utils/menstrualCrypto.js';
import {
  addDaysYmd,
  diffDaysYmd,
  getMonthDaysYmdList,
  getTodayYmd,
  normalizeDateInputToYmd,
  ymdToUtcMidday,
} from '../utils/menstrualDate.js';

function toObjectId(id) {
  return new mongoose.Types.ObjectId(String(id));
}

function safeDecryptSensitiveText(payload, fieldName = 'notes') {
  if (!payload) return '';
  try {
    return decryptSensitiveText(payload);
  } catch (err) {
    console.warn(`[MENSTRUAL] Failed to decrypt ${fieldName}:`, err?.message || 'Decryption error');
    return '';
  }
}

function serializePeriod(doc, computed = {}, { includeNotes = true } = {}) {
  const startDateKey = doc.startDateKey;
  const endDateKey = doc.endDateKey || null;
  const isOngoing = !endDateKey;
  const computedDuration =
    endDateKey && startDateKey ? diffDaysYmd(startDateKey, endDateKey) + 1 : null;

  return {
    id: String(doc._id),
    startDate: startDateKey,
    endDate: endDateKey,
    isOngoing,
    flow: doc.flow || null,
    notes: includeNotes ? safeDecryptSensitiveText(doc.notesEncrypted, 'periodNotes') : '',
    durationDays:
      computed.durationDays !== undefined ? computed.durationDays : computedDuration,
    cycleLengthDays:
      computed.cycleLengthDays !== undefined ? computed.cycleLengthDays : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function serializeSymptom(doc, { includeNotes = true } = {}) {
  return {
    id: String(doc._id),
    date: doc.dateKey,
    symptoms: decryptSensitiveArray(doc.symptomsEncrypted),
    mood: decryptSensitiveArray(doc.moodEncrypted),
    flow: doc.flow || null,
    painLevel: doc.painLevel ?? null,
    energyLevel: doc.energyLevel ?? null,
    sleepQuality: doc.sleepQuality ?? null,
    notes: includeNotes ? safeDecryptSensitiveText(doc.notesEncrypted, 'symptomNotes') : '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function getEffectiveEndYmd(periodDoc, isLatest, todayYmd) {
  if (periodDoc.endDateKey) return periodDoc.endDateKey;
  return isLatest ? todayYmd : periodDoc.startDateKey;
}

async function assertNoPeriodOverlap(userId, startYmd, endYmd, excludeId = null) {
  const uid = toObjectId(userId);
  const query = { userId: uid };
  if (excludeId) {
    query._id = { $ne: toObjectId(excludeId) };
  }
  const existingPeriods = (await MenstrualPeriod.find(query).lean()).sort((a, b) =>
    a.startDateKey.localeCompare(b.startDateKey)
  );
  const latestExisting =
    existingPeriods.length > 0 ? existingPeriods[existingPeriods.length - 1] : null;

  for (const existing of existingPeriods) {
    const isLatestExisting = latestExisting && String(existing._id) === String(latestExisting._id);
    const existingRange = existing.endDateKey
      ? `${existing.startDateKey} to ${existing.endDateKey}`
      : `${existing.startDateKey} (start date only)`;
    const conflictDetails = {
      conflictingPeriodId: String(existing._id),
      startDate: existing.startDateKey,
      endDate: existing.endDateKey || null,
    };

    if (!endYmd && !existing.endDateKey) {
      if (startYmd === existing.startDateKey) {
        throw new ConflictError(
          `A period starting on ${existing.startDateKey} already exists.`,
          ERROR_CODES.CONFLICT,
          conflictDetails
        );
      }
      if (isLatestExisting && startYmd > existing.startDateKey) {
        throw new ConflictError(
          `An ongoing period starting on ${existing.startDateKey} already exists. End it before logging another ongoing period.`,
          ERROR_CODES.CONFLICT,
          conflictDetails
        );
      }
      continue;
    }

    if (!endYmd && existing.endDateKey) {
      if (startYmd >= existing.startDateKey && startYmd <= existing.endDateKey) {
        throw new ConflictError(
          `Selected start date overlaps with an existing period record (${existingRange}).`,
          ERROR_CODES.CONFLICT,
          conflictDetails
        );
      }
      continue;
    }

    if (endYmd && !existing.endDateKey) {
      if (existing.startDateKey >= startYmd && existing.startDateKey <= endYmd) {
        throw new ConflictError(
          `Selected dates overlap with an existing period record (${existingRange}).`,
          ERROR_CODES.CONFLICT,
          conflictDetails
        );
      }
      if (isLatestExisting && endYmd >= existing.startDateKey) {
        throw new ConflictError(
          `An ongoing period starting on ${existing.startDateKey} already exists. End it or choose an earlier end date.`,
          ERROR_CODES.CONFLICT,
          conflictDetails
        );
      }
      continue;
    }

    // Both records have explicit start and end dates
    if (startYmd <= existing.endDateKey && existing.startDateKey <= endYmd) {
      throw new ConflictError(
        `Selected dates overlap with an existing period record (${existingRange}).`,
        ERROR_CODES.CONFLICT,
        conflictDetails
      );
    }
  }
}

export function computeCycleAnalytics(periodDocsAsc = [], todayYmd = getTodayYmd()) {
  const sorted = [...periodDocsAsc].sort((a, b) =>
    a.startDateKey.localeCompare(b.startDateKey)
  );

  const enrichedAsc = sorted.map((doc, idx) => {
    const isOngoing = !doc.endDateKey;
    const durationDays =
      !isOngoing && doc.endDateKey
        ? diffDaysYmd(doc.startDateKey, doc.endDateKey) + 1
        : null;
    const cycleLengthDays =
      idx > 0 ? diffDaysYmd(sorted[idx - 1].startDateKey, doc.startDateKey) : null;

    return {
      doc,
      startDateKey: doc.startDateKey,
      endDateKey: doc.endDateKey || null,
      isOngoing,
      durationDays,
      cycleLengthDays,
    };
  });

  const completedDurations = enrichedAsc
    .map((p) => p.durationDays)
    .filter((d) => typeof d === 'number' && d >= 1);

  const completedCycleLengths = enrichedAsc
    .map((p) => p.cycleLengthDays)
    .filter((c) => typeof c === 'number' && c >= 1);

  const averagePeriodDuration =
    completedDurations.length > 0
      ? Math.round(
          completedDurations.reduce((sum, val) => sum + val, 0) / completedDurations.length
        )
      : null;

  const recentCyclesForAverage = completedCycleLengths.slice(-6);
  const averageCycleLength =
    recentCyclesForAverage.length > 0
      ? Math.round(
          recentCyclesForAverage.reduce((sum, val) => sum + val, 0) /
            recentCyclesForAverage.length
        )
      : null;

  const shortestCycle =
    completedCycleLengths.length > 0 ? Math.min(...completedCycleLengths) : null;
  const longestCycle =
    completedCycleLengths.length > 0 ? Math.max(...completedCycleLengths) : null;
  const cycleVariationDays =
    shortestCycle !== null && longestCycle !== null ? longestCycle - shortestCycle : null;

  let regularityStatus = 'insufficient_data';
  if (completedCycleLengths.length >= MIN_COMPLETED_CYCLES_FOR_PREDICTION) {
    if (cycleVariationDays <= 4) regularityStatus = 'very_regular';
    else if (cycleVariationDays <= 8) regularityStatus = 'regular';
    else regularityStatus = 'irregular';
  }

  const hasSufficientPredictionData =
    completedCycleLengths.length >= MIN_COMPLETED_CYCLES_FOR_PREDICTION &&
    averageCycleLength !== null;

  const latestPeriod = enrichedAsc.length > 0 ? enrichedAsc[enrichedAsc.length - 1] : null;
  const ongoingPeriod = latestPeriod?.isOngoing ? latestPeriod : null;

  const rawCycleDay = latestPeriod
    ? diffDaysYmd(latestPeriod.startDateKey, todayYmd) + 1
    : null;
  const currentCycleDay = rawCycleDay !== null && rawCycleDay >= 1 ? rawCycleDay : null;

  let predictedNextPeriodDate = null;
  let predictedNextPeriodEndDate = null;
  let daysUntilPredictedPeriod = null;
  let estimatedOvulationDate = null;
  let estimatedFertileWindow = null;
  let estimatedSafeWindows = null;

  if (hasSufficientPredictionData && latestPeriod) {
    predictedNextPeriodDate = addDaysYmd(latestPeriod.startDateKey, averageCycleLength);
    const predictedSpan = averagePeriodDuration || 5;
    predictedNextPeriodEndDate = addDaysYmd(predictedNextPeriodDate, predictedSpan - 1);
    daysUntilPredictedPeriod = diffDaysYmd(todayYmd, predictedNextPeriodDate);

    // Dynamic ovulation estimate anchored to user's own average cycle length (~14-day luteal offset)
    const ovulationOffset = Math.max(7, averageCycleLength - 14);
    estimatedOvulationDate = addDaysYmd(latestPeriod.startDateKey, ovulationOffset);
    estimatedFertileWindow = {
      startDate: addDaysYmd(estimatedOvulationDate, -5),
      endDate: addDaysYmd(estimatedOvulationDate, 1),
    };

    const currentPeriodEndForSafe =
      latestPeriod.endDateKey ||
      addDaysYmd(latestPeriod.startDateKey, (averagePeriodDuration || 5) - 1);
    const preSafeStart = addDaysYmd(currentPeriodEndForSafe, 1);
    const preSafeEnd = addDaysYmd(estimatedFertileWindow.startDate, -1);
    const postSafeStart = addDaysYmd(estimatedFertileWindow.endDate, 1);
    const postSafeEnd = addDaysYmd(predictedNextPeriodDate, -1);

    estimatedSafeWindows = {
      preOvulation:
        preSafeStart && preSafeEnd && preSafeStart <= preSafeEnd
          ? { startDate: preSafeStart, endDate: preSafeEnd }
          : null,
      postOvulation:
        postSafeStart && postSafeEnd && postSafeStart <= postSafeEnd
          ? { startDate: postSafeStart, endDate: postSafeEnd }
          : null,
    };
  }

  let currentPhase = null;
  if (latestPeriod) {
    const inRecordedPeriod =
      latestPeriod.isOngoing ||
      (latestPeriod.endDateKey &&
        todayYmd >= latestPeriod.startDateKey &&
        todayYmd <= latestPeriod.endDateKey);

    if (inRecordedPeriod) {
      currentPhase = {
        key: 'menstrual',
        label: 'Menstrual Phase',
        isEstimate: false,
        description: 'Recorded menstrual phase based on your active period log.',
      };
    } else if (hasSufficientPredictionData && estimatedFertileWindow) {
      if (
        todayYmd >= estimatedFertileWindow.startDate &&
        todayYmd <= estimatedFertileWindow.endDate
      ) {
        currentPhase = {
          key: 'ovulation',
          label: 'Ovulation Window (Est.)',
          isEstimate: true,
          description:
            'Estimated mid-cycle window derived from your historical cycle average.',
        };
      } else if (todayYmd < estimatedFertileWindow.startDate) {
        currentPhase = {
          key: 'follicular',
          label: 'Follicular Phase (Est.)',
          isEstimate: true,
          description: 'Estimated pre-ovulation phase following your recent period.',
        };
      } else {
        currentPhase = {
          key: 'luteal',
          label: 'Luteal Phase (Est.)',
          isEstimate: true,
          description: 'Estimated post-ovulation phase leading up to your next cycle.',
        };
      }
    } else {
      currentPhase = {
        key: 'tracking',
        label: 'Cycle Tracking',
        isEstimate: false,
        description:
          `Log at least ${MIN_COMPLETED_CYCLES_FOR_PREDICTION} completed cycles to unlock personalized phase estimates.`,
      };
    }
  }

  const isTodayEstimatedSafeDay = Boolean(
    hasSufficientPredictionData &&
      currentPhase?.key !== 'menstrual' &&
      estimatedSafeWindows &&
      ((estimatedSafeWindows.preOvulation &&
        todayYmd >= estimatedSafeWindows.preOvulation.startDate &&
        todayYmd <= estimatedSafeWindows.preOvulation.endDate) ||
        (estimatedSafeWindows.postOvulation &&
          todayYmd >= estimatedSafeWindows.postOvulation.startDate &&
          todayYmd <= estimatedSafeWindows.postOvulation.endDate))
  );

  return {
    enrichedAsc,
    latestPeriod,
    ongoingPeriod,
    completedCyclesCount: completedCycleLengths.length,
    recordedPeriodsCount: enrichedAsc.length,
    minCyclesRequired: MIN_COMPLETED_CYCLES_FOR_PREDICTION,
    hasSufficientPredictionData,
    currentCycleDay,
    currentPhase,
    averageCycleLength,
    averagePeriodDuration,
    shortestCycle,
    longestCycle,
    cycleVariationDays,
    regularityStatus,
    predictedNextPeriodDate,
    predictedNextPeriodEndDate,
    daysUntilPredictedPeriod,
    estimatedOvulationDate,
    estimatedFertileWindow,
    estimatedSafeWindows,
    isTodayEstimatedSafeDay,
  };
}

async function findUserSafe(uid) {
  if (typeof User?.findById !== 'function') return null;
  const q = User.findById(uid);
  if (!q) return null;
  return typeof q.select === 'function' ? q.select('gender name').lean() : q;
}

async function findActivePartnerConnectionSafe(uid) {
  if (typeof PartnerConnection?.findOne !== 'function') return null;
  const q = PartnerConnection.findOne({ userIds: uid, status: 'active' });
  if (!q) return null;
  return typeof q.lean === 'function' ? q.lean() : q;
}

async function notifyPartnerOfPeriod(userId, { action, startYmd, endYmd, flow }) {
  try {
    const uid = toObjectId(userId);
    const connection = await findActivePartnerConnectionSafe(uid);
    if (!connection) return;

    const partnerId = connection.userIds.find((id) => String(id) !== String(userId));
    if (!partnerId) return;

    const actor = await findUserSafe(uid);
    const actorName = actor?.name || 'Your partner';
    const rangeText = endYmd ? `${startYmd} to ${endYmd}` : `started ${startYmd}`;
    const flowText = flow ? ` • ${flow} flow` : '';
    const verb = action === 'updated' ? 'updated period details' : 'logged a period';

    if (mongoose.connection.readyState !== 1) return;

    const notif = await PartnerNotification.create({
      userId: partnerId,
      actorId: uid,
      type: 'MENSTRUAL_SHARED',
      title: 'Period Update 🌸',
      message: `${actorName} ${verb}: ${rangeText}${flowText}.`,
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
    // Ignore notification errors so period logging always succeeds
  }
}

async function resolveCycleViewContext(userId) {
  const uid = toObjectId(userId);
  const currentUser = await findUserSafe(uid);

  if (currentUser?.gender === 'male') {
    const connection = await findActivePartnerConnectionSafe(uid);
    const partnerObjId = connection?.userIds?.find((id) => String(id) !== String(userId));
    if (partnerObjId) {
      const partner = await findUserSafe(partnerObjId);
      if (partner && partner.gender === 'female') {
        return {
          targetUserId: toObjectId(partnerObjId),
          isReadOnly: true,
          ownerName: partner?.name || 'Partner',
          noPartner: false,
        };
      }
    }
    return {
      targetUserId: uid,
      isReadOnly: true,
      ownerName: null,
      noPartner: true,
    };
  }

  return {
    targetUserId: uid,
    isReadOnly: false,
    ownerName: currentUser?.name || null,
    noPartner: false,
  };
}

async function assertCanWriteCycle(userId) {
  const uid = toObjectId(userId);
  const currentUser = await findUserSafe(uid);
  if (currentUser?.gender === 'male') {
    throw new ForbiddenError('Partner cycle records are read-only');
  }
}

export async function createPeriod(userId, payload) {
  await assertCanWriteCycle(userId);
  const uid = toObjectId(userId);
  const todayYmd = getTodayYmd();
  const startYmd = normalizeDateInputToYmd(payload.startDate);
  const endYmd = payload.endDate ? normalizeDateInputToYmd(payload.endDate) : null;

  if (!startYmd) {
    throw new ValidationError('Invalid period start date');
  }
  if (startYmd > todayYmd) {
    throw new ValidationError('Period start date cannot be in the future');
  }
  if (endYmd) {
    if (endYmd < startYmd) {
      throw new ValidationError('Period end date cannot be earlier than start date');
    }
    if (endYmd > todayYmd) {
      throw new ValidationError('Period end date cannot be in the future');
    }
    if (diffDaysYmd(startYmd, endYmd) + 1 > 45) {
      throw new ValidationError('Period duration cannot exceed 45 days in a single log');
    }
  }

  await assertNoPeriodOverlap(uid, startYmd, endYmd);

  const created = await MenstrualPeriod.create({
    userId: uid,
    startDate: ymdToUtcMidday(startYmd),
    startDateKey: startYmd,
    endDate: endYmd ? ymdToUtcMidday(endYmd) : null,
    endDateKey: endYmd,
    flow: payload.flow ?? null,
    notesEncrypted: encryptSensitiveText(payload.notes),
  });

  await notifyPartnerOfPeriod(userId, {
    action: 'created',
    startYmd,
    endYmd,
    flow: payload.flow ?? null,
  });

  return serializePeriod(created);
}

export async function listPeriods(userId, query = {}) {
  const { targetUserId, isReadOnly } = await resolveCycleViewContext(userId);
  const uid = targetUserId;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;

  const allDocsAsc = await MenstrualPeriod.find({ userId: uid })
    .sort({ startDateKey: 1, createdAt: 1 })
    .lean();

  const { enrichedAsc } = computeCycleAnalytics(allDocsAsc);

  let items = enrichedAsc
    .map((entry) =>
      serializePeriod(
        entry.doc,
        {
          durationDays: entry.durationDays,
          cycleLengthDays: entry.cycleLengthDays,
        },
        { includeNotes: !isReadOnly }
      )
    )
    .reverse();

  if (query.month && query.year) {
    const monthPrefix = `${query.year}-${String(query.month).padStart(2, '0')}`;
    items = items.filter(
      (item) =>
        item.startDate.startsWith(monthPrefix) ||
        (item.endDate && item.endDate.startsWith(monthPrefix))
    );
  } else if (query.year) {
    const yearPrefix = `${query.year}-`;
    items = items.filter(
      (item) =>
        item.startDate.startsWith(yearPrefix) ||
        (item.endDate && item.endDate.startsWith(yearPrefix))
    );
  }

  if (query.search) {
    const q = query.search.trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.startDate.includes(q) ||
        (item.endDate && item.endDate.includes(q)) ||
        (item.flow && item.flow.toLowerCase().includes(q))
    );
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;
  const paginated = items.slice(offset, offset + limit);

  return {
    items: paginated,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function getPeriodById(userId, periodId) {
  const uid = toObjectId(userId);
  const doc = await MenstrualPeriod.findOne({ _id: toObjectId(periodId), userId: uid }).lean();
  if (!doc) {
    throw new NotFoundError('Period record not found');
  }

  const allDocsAsc = await MenstrualPeriod.find({ userId: uid })
    .sort({ startDateKey: 1, createdAt: 1 })
    .lean();
  const { enrichedAsc } = computeCycleAnalytics(allDocsAsc);
  const matched = enrichedAsc.find((e) => String(e.doc._id) === String(doc._id));

  return serializePeriod(doc, {
    durationDays: matched?.durationDays,
    cycleLengthDays: matched?.cycleLengthDays,
  });
}

export async function updatePeriod(userId, periodId, payload) {
  await assertCanWriteCycle(userId);
  const uid = toObjectId(userId);
  const existing = await MenstrualPeriod.findOne({ _id: toObjectId(periodId), userId: uid });
  if (!existing) {
    throw new NotFoundError('Period record not found');
  }

  const todayYmd = getTodayYmd();
  const nextStartYmd =
    payload.startDate !== undefined
      ? normalizeDateInputToYmd(payload.startDate)
      : existing.startDateKey;

  let nextEndYmd = existing.endDateKey || null;
  if (payload.endDate !== undefined) {
    nextEndYmd = payload.endDate ? normalizeDateInputToYmd(payload.endDate) : null;
  }

  if (!nextStartYmd) {
    throw new ValidationError('Invalid period start date');
  }
  if (nextStartYmd > todayYmd) {
    throw new ValidationError('Period start date cannot be in the future');
  }
  if (nextEndYmd) {
    if (nextEndYmd < nextStartYmd) {
      throw new ValidationError('Period end date cannot be earlier than start date');
    }
    if (nextEndYmd > todayYmd) {
      throw new ValidationError('Period end date cannot be in the future');
    }
    if (diffDaysYmd(nextStartYmd, nextEndYmd) + 1 > 45) {
      throw new ValidationError('Period duration cannot exceed 45 days in a single log');
    }
  }

  await assertNoPeriodOverlap(uid, nextStartYmd, nextEndYmd, existing._id);

  existing.startDate = ymdToUtcMidday(nextStartYmd);
  existing.startDateKey = nextStartYmd;
  existing.endDate = nextEndYmd ? ymdToUtcMidday(nextEndYmd) : null;
  existing.endDateKey = nextEndYmd;
  if (payload.flow !== undefined) {
    existing.flow = payload.flow ?? null;
  }
  if (payload.notes !== undefined) {
    existing.notesEncrypted = encryptSensitiveText(payload.notes);
  }

  await existing.save();
  await notifyPartnerOfPeriod(userId, {
    action: 'updated',
    startYmd: nextStartYmd,
    endYmd: nextEndYmd,
    flow: existing.flow ?? null,
  });
  return getPeriodById(userId, existing._id);
}

export async function deletePeriod(userId, periodId) {
  await assertCanWriteCycle(userId);
  const uid = toObjectId(userId);
  const deleted = await MenstrualPeriod.findOneAndDelete({
    _id: toObjectId(periodId),
    userId: uid,
  });
  if (!deleted) {
    throw new NotFoundError('Period record not found');
  }
  return { id: String(deleted._id), deleted: true };
}

export async function upsertSymptom(userId, payload) {
  await assertCanWriteCycle(userId);
  const uid = toObjectId(userId);
  const todayYmd = getTodayYmd();
  const dateKey = normalizeDateInputToYmd(payload.date);

  if (!dateKey) {
    throw new ValidationError('Invalid date');
  }
  if (dateKey > todayYmd) {
    throw new ValidationError('Cannot log symptoms for a future date');
  }

  const uniqueSymptoms = [...new Set(payload.symptoms || [])];
  const uniqueMoods = [...new Set(payload.mood || [])];

  const existing = await DailySymptom.findOne({ userId: uid, dateKey });
  if (existing) {
    existing.date = ymdToUtcMidday(dateKey);
    existing.symptomsEncrypted = encryptSensitiveArray(uniqueSymptoms);
    existing.moodEncrypted = encryptSensitiveArray(uniqueMoods);
    existing.flow = payload.flow ?? null;
    existing.painLevel = payload.painLevel ?? null;
    existing.energyLevel = payload.energyLevel ?? null;
    existing.sleepQuality = payload.sleepQuality ?? null;
    existing.notesEncrypted = encryptSensitiveText(payload.notes);
    await existing.save();
    return { item: serializeSymptom(existing), updated: true };
  }

  const created = await DailySymptom.create({
    userId: uid,
    date: ymdToUtcMidday(dateKey),
    dateKey,
    symptomsEncrypted: encryptSensitiveArray(uniqueSymptoms),
    moodEncrypted: encryptSensitiveArray(uniqueMoods),
    flow: payload.flow ?? null,
    painLevel: payload.painLevel ?? null,
    energyLevel: payload.energyLevel ?? null,
    sleepQuality: payload.sleepQuality ?? null,
    notesEncrypted: encryptSensitiveText(payload.notes),
  });

  return { item: serializeSymptom(created), updated: false };
}

export async function updateSymptom(userId, symptomId, payload) {
  await assertCanWriteCycle(userId);
  const uid = toObjectId(userId);
  const existing = await DailySymptom.findOne({ _id: toObjectId(symptomId), userId: uid });
  if (!existing) {
    throw new NotFoundError('Daily symptom record not found');
  }

  const todayYmd = getTodayYmd();
  if (payload.date !== undefined) {
    const nextDateKey = normalizeDateInputToYmd(payload.date);
    if (!nextDateKey) throw new ValidationError('Invalid date');
    if (nextDateKey > todayYmd) {
      throw new ValidationError('Cannot log symptoms for a future date');
    }
    if (nextDateKey !== existing.dateKey) {
      const conflict = await DailySymptom.findOne({
        userId: uid,
        dateKey: nextDateKey,
        _id: { $ne: existing._id },
      }).lean();
      if (conflict) {
        throw new ConflictError(`A daily symptom log already exists for ${nextDateKey}.`);
      }
      existing.dateKey = nextDateKey;
      existing.date = ymdToUtcMidday(nextDateKey);
    }
  }

  if (payload.symptoms !== undefined) {
    existing.symptomsEncrypted = encryptSensitiveArray([...new Set(payload.symptoms)]);
  }
  if (payload.mood !== undefined) {
    existing.moodEncrypted = encryptSensitiveArray([...new Set(payload.mood)]);
  }
  if (payload.flow !== undefined) {
    existing.flow = payload.flow ?? null;
  }
  if (payload.painLevel !== undefined) {
    existing.painLevel = payload.painLevel ?? null;
  }
  if (payload.energyLevel !== undefined) {
    existing.energyLevel = payload.energyLevel ?? null;
  }
  if (payload.sleepQuality !== undefined) {
    existing.sleepQuality = payload.sleepQuality ?? null;
  }
  if (payload.notes !== undefined) {
    existing.notesEncrypted = encryptSensitiveText(payload.notes);
  }

  await existing.save();
  return serializeSymptom(existing);
}

export async function listSymptoms(userId, query = {}) {
  const { targetUserId, isReadOnly } = await resolveCycleViewContext(userId);
  const uid = targetUserId;
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 31;

  const filter = { userId: uid };
  if (query.date) {
    filter.dateKey = normalizeDateInputToYmd(query.date);
  } else if (query.month && query.year) {
    const prefix = `${query.year}-${String(query.month).padStart(2, '0')}`;
    filter.dateKey = { $regex: `^${prefix}-` };
  } else if (query.year) {
    filter.dateKey = { $regex: `^${query.year}-` };
  } else if (query.startDate || query.endDate) {
    filter.dateKey = {};
    if (query.startDate) filter.dateKey.$gte = normalizeDateInputToYmd(query.startDate);
    if (query.endDate) filter.dateKey.$lte = normalizeDateInputToYmd(query.endDate);
  }

  const docs = await DailySymptom.find(filter)
    .sort({ dateKey: -1, createdAt: -1 })
    .lean();

  const total = docs.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;
  const items = docs
    .slice(offset, offset + limit)
    .map((doc) => serializeSymptom(doc, { includeNotes: !isReadOnly }));

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function deleteSymptom(userId, symptomId) {
  await assertCanWriteCycle(userId);
  const uid = toObjectId(userId);
  const deleted = await DailySymptom.findOneAndDelete({
    _id: toObjectId(symptomId),
    userId: uid,
  });
  if (!deleted) {
    throw new NotFoundError('Daily symptom record not found');
  }
  return { id: String(deleted._id), deleted: true };
}

function countPeriodDaysInMonth(periodsAsc, year, month, todayYmd) {
  const monthDays = getMonthDaysYmdList(year, month);
  let count = 0;
  for (const dayKey of monthDays) {
    const covered = periodsAsc.some((p, idx) => {
      const effectiveEnd = getEffectiveEndYmd(p, idx === periodsAsc.length - 1, todayYmd);
      return dayKey >= p.startDateKey && dayKey <= effectiveEnd;
    });
    if (covered) count += 1;
  }
  return count;
}

function buildEffectiveCycleProjection(analytics, todayYmd) {
  if (!analytics.latestPeriod) return null;

  const predictionMode = analytics.hasSufficientPredictionData
    ? 'personalized'
    : analytics.completedCyclesCount === 1 && analytics.averageCycleLength
      ? 'single_cycle_adjusted'
      : 'baseline_28';

  const effectiveCycleLength =
    predictionMode === 'baseline_28' ? 28 : analytics.averageCycleLength;
  const effectivePeriodSpan = analytics.averagePeriodDuration || 5;
  const ovulationOffset = Math.max(7, effectiveCycleLength - 14);

  const latest = analytics.latestPeriod;
  const currentStart = latest.startDateKey;
  const currentEnd =
    latest.endDateKey || addDaysYmd(currentStart, effectivePeriodSpan - 1);

  const predictedNextPeriodDate =
    analytics.predictedNextPeriodDate || addDaysYmd(currentStart, effectiveCycleLength);
  const predictedNextPeriodEndDate =
    analytics.predictedNextPeriodEndDate ||
    addDaysYmd(predictedNextPeriodDate, effectivePeriodSpan - 1);
  const daysUntilPredictedPeriod =
    analytics.daysUntilPredictedPeriod ?? diffDaysYmd(todayYmd, predictedNextPeriodDate);

  const estimatedOvulationDate =
    analytics.estimatedOvulationDate || addDaysYmd(currentStart, ovulationOffset);
  const estimatedFertileWindow = analytics.estimatedFertileWindow || {
    startDate: addDaysYmd(estimatedOvulationDate, -5),
    endDate: addDaysYmd(estimatedOvulationDate, 1),
  };

  const preStart = addDaysYmd(currentEnd, 1);
  const preEnd = addDaysYmd(estimatedFertileWindow.startDate, -1);
  const postStart = addDaysYmd(estimatedFertileWindow.endDate, 1);
  const postEnd = addDaysYmd(predictedNextPeriodDate, -1);

  const estimatedSafeWindows = analytics.estimatedSafeWindows || {
    preOvulation:
      preStart && preEnd && preStart <= preEnd
        ? { startDate: preStart, endDate: preEnd }
        : null,
    postOvulation:
      postStart && postEnd && postStart <= postEnd
        ? { startDate: postStart, endDate: postEnd }
        : null,
  };

  const inRecordedPeriod =
    latest.isOngoing ||
    (latest.endDateKey && todayYmd >= latest.startDateKey && todayYmd <= latest.endDateKey);

  let currentPhase = analytics.currentPhase;
  if (!analytics.hasSufficientPredictionData && !inRecordedPeriod) {
    if (
      todayYmd >= estimatedFertileWindow.startDate &&
      todayYmd <= estimatedFertileWindow.endDate
    ) {
      currentPhase = {
        key: 'ovulation',
        label: 'Ovulation Window (Est.)',
        isEstimate: true,
        description:
          predictionMode === 'single_cycle_adjusted'
            ? 'Early estimate adjusted from your last cycle interval.'
            : 'Initial ~28-day baseline estimate from your last period.',
      };
    } else if (todayYmd < estimatedFertileWindow.startDate) {
      currentPhase = {
        key: 'follicular',
        label: 'Follicular Phase (Est.)',
        isEstimate: true,
        description:
          predictionMode === 'single_cycle_adjusted'
            ? 'Early estimate adjusted from your last cycle interval.'
            : 'Initial ~28-day baseline estimate from your last period.',
      };
    } else {
      currentPhase = {
        key: 'luteal',
        label: 'Luteal Phase (Est.)',
        isEstimate: true,
        description:
          predictionMode === 'single_cycle_adjusted'
            ? 'Early estimate adjusted from your last cycle interval.'
            : 'Initial ~28-day baseline estimate from your last period.',
      };
    }
  }

  const isTodayEstimatedSafeDay = Boolean(
    !inRecordedPeriod &&
      ((estimatedSafeWindows.preOvulation &&
        todayYmd >= estimatedSafeWindows.preOvulation.startDate &&
        todayYmd <= estimatedSafeWindows.preOvulation.endDate) ||
        (estimatedSafeWindows.postOvulation &&
          todayYmd >= estimatedSafeWindows.postOvulation.startDate &&
          todayYmd <= estimatedSafeWindows.postOvulation.endDate))
  );

  return {
    predictionMode,
    effectiveCycleLength,
    effectivePeriodSpan,
    ovulationOffset,
    predictedNextPeriodDate,
    predictedNextPeriodEndDate,
    daysUntilPredictedPeriod,
    estimatedOvulationDate,
    estimatedFertileWindow,
    estimatedSafeWindows,
    isTodayEstimatedSafeDay,
    currentPhase,
  };
}

export async function getDashboard(userId) {
  const { targetUserId, isReadOnly, ownerName, noPartner } = await resolveCycleViewContext(userId);
  const uid = targetUserId;
  const todayYmd = getTodayYmd();

  const [periodDocs, recentSymptomDocs] = await Promise.all([
    MenstrualPeriod.find({ userId: uid }).sort({ startDateKey: 1, createdAt: 1 }).lean(),
    DailySymptom.find({ userId: uid }).sort({ dateKey: -1 }).limit(5).lean(),
  ]);

  const analytics = computeCycleAnalytics(periodDocs, todayYmd);
  const projection = buildEffectiveCycleProjection(analytics, todayYmd);
  const [todayYear, todayMonth] = todayYmd.split('-').map(Number);

  const recentPeriods = analytics.enrichedAsc
    .slice(-5)
    .reverse()
    .map((entry) =>
      serializePeriod(
        entry.doc,
        {
          durationDays: entry.durationDays,
          cycleLengthDays: entry.cycleLengthDays,
        },
        { includeNotes: !isReadOnly }
      )
    );

  return {
    today: todayYmd,
    timezone: 'Asia/Kolkata',
    isReadOnly,
    ownerName,
    noPartner,
    hasData: analytics.recordedPeriodsCount > 0 || recentSymptomDocs.length > 0,
    overview: {
      currentCycleDay: analytics.currentCycleDay,
      currentPhase: projection?.currentPhase || analytics.currentPhase,
      lastPeriodStartDate: analytics.latestPeriod?.startDateKey || null,
      lastPeriodEndDate: analytics.latestPeriod?.endDateKey || null,
      hasOngoingPeriod: Boolean(analytics.ongoingPeriod),
      ongoingPeriodId: analytics.ongoingPeriod ? String(analytics.ongoingPeriod.doc._id) : null,
      predictedNextPeriodDate: projection?.predictedNextPeriodDate || null,
      predictedNextPeriodEndDate: projection?.predictedNextPeriodEndDate || null,
      daysUntilPredictedPeriod: projection?.daysUntilPredictedPeriod ?? null,
      estimatedOvulationDate: projection?.estimatedOvulationDate || null,
      estimatedFertileWindow: projection?.estimatedFertileWindow || null,
      estimatedSafeWindows: projection?.estimatedSafeWindows || null,
      isTodayEstimatedSafeDay: projection?.isTodayEstimatedSafeDay ?? false,
      predictionMode: projection?.predictionMode || 'none',
      effectiveCycleLength: projection?.effectiveCycleLength || null,
      averageCycleLength: analytics.averageCycleLength,
      averagePeriodDuration: analytics.averagePeriodDuration,
      hasSufficientPredictionData: analytics.hasSufficientPredictionData,
      completedCyclesCount: analytics.completedCyclesCount,
      minCyclesRequired: analytics.minCyclesRequired,
    },
    monthlyOverview: {
      month: todayMonth,
      year: todayYear,
      periodDaysThisMonth: countPeriodDaysInMonth(periodDocs, todayYear, todayMonth, todayYmd),
      averageCycleDuration: analytics.averagePeriodDuration,
      regularityStatus: analytics.regularityStatus,
      cycleVariationDays: analytics.cycleVariationDays,
      upcomingPredictedPeriod: projection?.predictedNextPeriodDate || null,
    },
    recentActivity: {
      periods: recentPeriods,
      symptoms: recentSymptomDocs.map((doc) => serializeSymptom(doc, { includeNotes: !isReadOnly })),
    },
    disclaimer: MENSTRUAL_DISCLAIMER,
  };
}

export async function getCalendar(userId, { month, year }) {
  const { targetUserId, isReadOnly, ownerName, noPartner } = await resolveCycleViewContext(userId);
  const uid = targetUserId;
  const todayYmd = getTodayYmd();

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const [periodDocs, monthSymptoms] = await Promise.all([
    MenstrualPeriod.find({ userId: uid }).sort({ startDateKey: 1, createdAt: 1 }).lean(),
    DailySymptom.find({
      userId: uid,
      dateKey: { $regex: `^${monthPrefix}-` },
    }).lean(),
  ]);

  const analytics = computeCycleAnalytics(periodDocs, todayYmd);
  const symptomByDate = new Map(monthSymptoms.map((s) => [s.dateKey, s]));
  const monthDays = getMonthDaysYmdList(year, month);
  const monthLastYmd = monthDays[monthDays.length - 1];

  // Build projected future cycles up to the requested calendar month (personalized or initial baseline)
  const projection = buildEffectiveCycleProjection(analytics, todayYmd);
  const projectedCycles = [];
  const safeRanges = [];
  const isBaselineEstimate = projection?.predictionMode === 'baseline_28';

  if (analytics.latestPeriod && projection) {
    const avgCycle = projection.effectiveCycleLength;
    const avgPeriodSpan = projection.effectivePeriodSpan;
    const ovulationOffset = projection.ovulationOffset;

    const currentNextPeriod = projection.predictedNextPeriodDate;
    const currentNextPeriodEnd = projection.predictedNextPeriodEndDate;

    projectedCycles.push({
      predictedPeriodStart: currentNextPeriod,
      predictedPeriodEnd: currentNextPeriodEnd,
      ovulationDate: projection.estimatedOvulationDate,
      fertileStart: projection.estimatedFertileWindow.startDate,
      fertileEnd: projection.estimatedFertileWindow.endDate,
    });

    if (projection.estimatedSafeWindows?.preOvulation) {
      safeRanges.push(projection.estimatedSafeWindows.preOvulation);
    }
    if (projection.estimatedSafeWindows?.postOvulation) {
      safeRanges.push(projection.estimatedSafeWindows.postOvulation);
    }

    let cycleStart = currentNextPeriod;
    let guard = 0;

    while (cycleStart <= monthLastYmd && guard < 18) {
      const cycleEnd = addDaysYmd(cycleStart, avgPeriodSpan - 1);
      const nextOvDay = addDaysYmd(cycleStart, ovulationOffset);
      const nextFertileStart = addDaysYmd(nextOvDay, -5);
      const nextFertileEnd = addDaysYmd(nextOvDay, 1);
      const nextCycleStart = addDaysYmd(cycleStart, avgCycle);

      projectedCycles.push({
        predictedPeriodStart: cycleStart,
        predictedPeriodEnd: cycleEnd,
        ovulationDate: nextOvDay,
        fertileStart: nextFertileStart,
        fertileEnd: nextFertileEnd,
      });

      const preStart = addDaysYmd(cycleEnd, 1);
      const preEnd = addDaysYmd(nextFertileStart, -1);
      if (preStart <= preEnd) safeRanges.push({ startDate: preStart, endDate: preEnd });

      const postStart = addDaysYmd(nextFertileEnd, 1);
      const postEnd = addDaysYmd(nextCycleStart, -1);
      if (postStart <= postEnd) safeRanges.push({ startDate: postStart, endDate: postEnd });

      cycleStart = nextCycleStart;
      guard += 1;
    }
  }

  const days = monthDays.map((dateKey) => {
    const matchedPeriod = periodDocs.find((p, idx) => {
      const effectiveEnd = getEffectiveEndYmd(p, idx === periodDocs.length - 1, todayYmd);
      return dateKey >= p.startDateKey && dateKey <= effectiveEnd;
    });

    const isActualPeriod = Boolean(matchedPeriod);
    const isPredictedPeriod =
      !isActualPeriod &&
      projectedCycles.some(
        (c) =>
          c.predictedPeriodStart &&
          c.predictedPeriodEnd &&
          dateKey >= c.predictedPeriodStart &&
          dateKey <= c.predictedPeriodEnd
      );
    const isEstimatedOvulation =
      !isActualPeriod &&
      projectedCycles.some((c) => c.ovulationDate && dateKey === c.ovulationDate);
    const isEstimatedFertile =
      !isActualPeriod &&
      projectedCycles.some(
        (c) => c.fertileStart && c.fertileEnd && dateKey >= c.fertileStart && dateKey <= c.fertileEnd
      );
    const isEstimatedSafeDay =
      !isActualPeriod &&
      !isPredictedPeriod &&
      !isEstimatedOvulation &&
      !isEstimatedFertile &&
      safeRanges.some((r) => dateKey >= r.startDate && dateKey <= r.endDate);

    const symptomDoc = symptomByDate.get(dateKey) || null;
    // Privacy rule: calendar cells never expose private notes or raw sensitive text
    const symptomItems = symptomDoc ? decryptSensitiveArray(symptomDoc.symptomsEncrypted) : [];
    const moodItems = symptomDoc ? decryptSensitiveArray(symptomDoc.moodEncrypted) : [];

    return {
      date: dateKey,
      isToday: dateKey === todayYmd,
      isActualPeriod,
      periodId: matchedPeriod ? String(matchedPeriod._id) : null,
      periodFlow: matchedPeriod?.flow || null,
      isPeriodOngoing: matchedPeriod ? !matchedPeriod.endDateKey : false,
      isPredictedPeriod,
      isEstimatedFertile,
      isEstimatedOvulation,
      isEstimatedSafeDay,
      hasSymptoms: Boolean(symptomDoc),
      symptomId: symptomDoc ? String(symptomDoc._id) : null,
      symptomCount: symptomItems.length,
      moodCount: moodItems.length,
      symptomFlow: symptomDoc?.flow || null,
      painLevel: symptomDoc?.painLevel ?? null,
    };
  });

  return {
    month,
    year,
    today: todayYmd,
    isReadOnly,
    ownerName,
    noPartner,
    hasSufficientPredictionData: analytics.hasSufficientPredictionData,
    isBaselineEstimate,
    days,
    disclaimer: MENSTRUAL_DISCLAIMER,
  };
}

export async function getInsights(userId) {
  const { targetUserId, isReadOnly, ownerName, noPartner } = await resolveCycleViewContext(userId);
  const uid = targetUserId;
  const todayYmd = getTodayYmd();

  const [periodDocs, symptomDocs] = await Promise.all([
    MenstrualPeriod.find({ userId: uid }).sort({ startDateKey: 1, createdAt: 1 }).lean(),
    DailySymptom.find({ userId: uid }).sort({ dateKey: 1 }).lean(),
  ]);

  const analytics = computeCycleAnalytics(periodDocs, todayYmd);

  const cycleLengthTrend = analytics.enrichedAsc
    .filter((p) => p.cycleLengthDays !== null)
    .slice(-12)
    .map((p) => ({
      startDate: p.startDateKey,
      cycleLength: p.cycleLengthDays,
    }));

  const periodDurationTrend = analytics.enrichedAsc
    .filter((p) => p.durationDays !== null)
    .slice(-12)
    .map((p) => ({
      startDate: p.startDateKey,
      durationDays: p.durationDays,
    }));

  const symptomCounts = new Map();
  const moodCounts = new Map();
  const monthlyStatsMap = new Map();

  for (const sDoc of symptomDocs) {
    const symptoms = decryptSensitiveArray(sDoc.symptomsEncrypted);
    const moods = decryptSensitiveArray(sDoc.moodEncrypted);

    for (const sym of symptoms) {
      symptomCounts.set(sym, (symptomCounts.get(sym) || 0) + 1);
    }
    for (const m of moods) {
      moodCounts.set(m, (moodCounts.get(m) || 0) + 1);
    }

    const monthKey = sDoc.dateKey.slice(0, 7);
    if (!monthlyStatsMap.has(monthKey)) {
      monthlyStatsMap.set(monthKey, { month: monthKey, periodDays: 0, symptomLogs: 0 });
    }
    monthlyStatsMap.get(monthKey).symptomLogs += 1;
  }

  analytics.enrichedAsc.forEach((p, idx) => {
    const effectiveEnd = getEffectiveEndYmd(
      p,
      idx === analytics.enrichedAsc.length - 1,
      todayYmd
    );
    let cursor = p.startDateKey;
    let guard = 0;
    while (cursor <= effectiveEnd && guard < 46) {
      const monthKey = cursor.slice(0, 7);
      if (!monthlyStatsMap.has(monthKey)) {
        monthlyStatsMap.set(monthKey, { month: monthKey, periodDays: 0, symptomLogs: 0 });
      }
      monthlyStatsMap.get(monthKey).periodDays += 1;
      cursor = addDaysYmd(cursor, 1);
      guard += 1;
    }
  });

  const symptomFrequency = Array.from(symptomCounts.entries())
    .map(([symptom, count]) => ({ symptom, count }))
    .sort((a, b) => b.count - a.count);

  const moodDistribution = Array.from(moodCounts.entries())
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count);

  const monthlyOverview = Array.from(monthlyStatsMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-12);

  return {
    statistics: {
      averageCycleLength: analytics.averageCycleLength,
      shortestCycle: analytics.shortestCycle,
      longestCycle: analytics.longestCycle,
      averagePeriodDuration: analytics.averagePeriodDuration,
      recordedCycles: analytics.recordedPeriodsCount,
      completedCycles: analytics.completedCyclesCount,
      cycleVariationDays: analytics.cycleVariationDays,
      regularityStatus: analytics.regularityStatus,
      hasSufficientPredictionData: analytics.hasSufficientPredictionData,
      minCyclesRequired: analytics.minCyclesRequired,
    },
    charts: {
      cycleLengthTrend,
      periodDurationTrend,
      symptomFrequency,
      moodDistribution,
      monthlyOverview,
    },
    disclaimer: MENSTRUAL_DISCLAIMER,
  };
}
