import { BadRequestError, ValidationError } from './AppError.js';

export function computeSplits({
  totalAmountPaise,
  splitType,
  participantIds,
  splitInputs = [],
}) {
  if (!Number.isInteger(totalAmountPaise) || totalAmountPaise <= 0) {
    throw new ValidationError('totalAmountPaise must be a positive integer');
  }

  const uniqueMemberIds = [...new Set(participantIds.map(String))].sort();
  if (uniqueMemberIds.length === 0) {
    throw new BadRequestError('At least one active trip member is required');
  }

  if (splitType === 'equal') {
    const targetIds =
      splitInputs.length > 0
        ? [...new Set(splitInputs.map((s) => String(s.userId)))].sort()
        : uniqueMemberIds;

    for (const id of targetIds) {
      if (!uniqueMemberIds.includes(id)) {
        throw new BadRequestError('Split participant is not an active member of this trip');
      }
    }

    const n = targetIds.length;
    const base = Math.floor(totalAmountPaise / n);
    const remainder = totalAmountPaise % n;
    const bpsBase = Math.floor(10000 / n);

    return targetIds.map((userId, index) => ({
      userId,
      shareBasisPoints: bpsBase + (index < 10000 % n ? 1 : 0),
      amountPaise: base + (index < remainder ? 1 : 0),
    }));
  }

  if (splitType === 'percentage') {
    if (!Array.isArray(splitInputs) || splitInputs.length === 0) {
      throw new ValidationError('Split percentages are required for percentage split');
    }

    const seen = new Set();
    const normalized = splitInputs.map((item) => {
      const uid = String(item.userId);
      if (!uniqueMemberIds.includes(uid)) {
        throw new BadRequestError('Split participant is not an active member of this trip');
      }
      if (seen.has(uid)) {
        throw new ValidationError('Duplicate userId in splits');
      }
      seen.add(uid);

      const bps =
        item.shareBasisPoints !== undefined && item.shareBasisPoints !== null
          ? Number(item.shareBasisPoints)
          : Math.round(Number(item.percentage || 0) * 100);

      if (!Number.isInteger(bps) || bps < 0 || bps > 10000) {
        throw new ValidationError('Each percentage must be between 0% and 100%');
      }
      return { userId: uid, bps };
    });

    const totalBps = normalized.reduce((sum, x) => sum + x.bps, 0);
    if (totalBps !== 10000) {
      throw new ValidationError('Split percentages must total exactly 100%');
    }

    // Hamilton largest-remainder allocation
    const withRemainders = normalized.map((item, idx) => {
      const exact = totalAmountPaise * item.bps;
      const floorAmt = Math.floor(exact / 10000);
      const rem = exact % 10000;
      return { ...item, idx, floorAmt, rem };
    });

    const allocated = withRemainders.reduce((sum, x) => sum + x.floorAmt, 0);
    let leftover = totalAmountPaise - allocated;

    const sortedForRemainder = [...withRemainders].sort(
      (a, b) => b.rem - a.rem || a.userId.localeCompare(b.userId)
    );
    for (let i = 0; i < sortedForRemainder.length && leftover > 0; i += 1) {
      sortedForRemainder[i].floorAmt += 1;
      leftover -= 1;
    }

    return withRemainders
      .sort((a, b) => a.idx - b.idx)
      .map((item) => ({
        userId: item.userId,
        shareBasisPoints: item.bps,
        amountPaise: item.floorAmt,
      }));
  }

  if (splitType === 'fixed') {
    if (!Array.isArray(splitInputs) || splitInputs.length === 0) {
      throw new ValidationError('Fixed split amounts are required');
    }

    const seen = new Set();
    const splits = splitInputs.map((item) => {
      const uid = String(item.userId);
      if (!uniqueMemberIds.includes(uid)) {
        throw new BadRequestError('Split participant is not an active member of this trip');
      }
      if (seen.has(uid)) {
        throw new ValidationError('Duplicate userId in splits');
      }
      seen.add(uid);

      const amountPaise = Number(item.amountPaise);
      if (!Number.isInteger(amountPaise) || amountPaise < 0) {
        throw new ValidationError('Fixed split amountPaise must be a non-negative integer');
      }
      return {
        userId: uid,
        shareBasisPoints: null,
        amountPaise,
      };
    });

    const sum = splits.reduce((acc, s) => acc + s.amountPaise, 0);
    if (sum !== totalAmountPaise) {
      throw new ValidationError(
        `Fixed split total (${sum} paise) must equal expense total (${totalAmountPaise} paise)`
      );
    }

    return splits;
  }

  throw new ValidationError(`Unsupported splitType: ${splitType}`);
}

export function normalizeContributions({ totalAmountPaise, paidBy, contributions, activeMemberIds }) {
  const memberSet = new Set(activeMemberIds.map(String));

  if (!Array.isArray(contributions) || contributions.length === 0) {
    if (!memberSet.has(String(paidBy))) {
      throw new BadRequestError('Payer must be an active member of this shared trip');
    }
    return {
      primaryPaidBy: String(paidBy),
      normalizedContributions: [{ userId: String(paidBy), amountPaise: totalAmountPaise }],
    };
  }

  const seen = new Set();
  const normalized = contributions.map((c) => {
    const uid = String(c.userId);
    if (!memberSet.has(uid)) {
      throw new BadRequestError('Contributor must be an active member of this shared trip');
    }
    if (seen.has(uid)) {
      throw new ValidationError('Duplicate userId in contributions');
    }
    seen.add(uid);
    const amountPaise = Number(c.amountPaise);
    if (!Number.isInteger(amountPaise) || amountPaise < 0) {
      throw new ValidationError('Contribution amountPaise must be a non-negative integer');
    }
    return { userId: uid, amountPaise };
  });

  const sum = normalized.reduce((acc, c) => acc + c.amountPaise, 0);
  if (sum !== totalAmountPaise) {
    throw new ValidationError(
      `Contributions total (${sum} paise) must equal expense total (${totalAmountPaise} paise)`
    );
  }

  const topContributor = [...normalized].sort((a, b) => b.amountPaise - a.amountPaise)[0];
  return {
    primaryPaidBy: topContributor.userId,
    normalizedContributions: normalized,
  };
}

export function computeSharedTripBalances({ members = [], expenses = [], settlements = [] }) {
  const ledger = new Map();

  for (const m of members) {
    const uid = String(m.userId);
    ledger.set(uid, {
      userId: uid,
      name: m.name || m.invitedEmail,
      email: m.email || m.invitedEmail,
      role: m.role,
      paidPaise: 0,
      sharePaise: 0,
      settledPaidPaise: 0,
      settledReceivedPaise: 0,
      netBalancePaise: 0,
    });
  }

  let totalTripExpensesPaise = 0;

  for (const exp of expenses) {
    const sign = exp.isRefund ? -1 : 1;
    totalTripExpensesPaise += sign * (exp.totalAmountPaise || 0);

    for (const c of exp.contributions || []) {
      const entry = ledger.get(String(c.userId));
      if (entry) {
        entry.paidPaise += sign * (c.amountPaise || 0);
      }
    }

    for (const s of exp.splits || []) {
      const entry = ledger.get(String(s.userId));
      if (entry) {
        entry.sharePaise += sign * (s.amountPaise || 0);
      }
    }
  }

  for (const st of settlements) {
    const fromEntry = ledger.get(String(st.fromUserId));
    const toEntry = ledger.get(String(st.toUserId));
    if (fromEntry) {
      fromEntry.settledPaidPaise += st.amountPaise || 0;
    }
    if (toEntry) {
      toEntry.settledReceivedPaise += st.amountPaise || 0;
    }
  }

  const memberBalances = [...ledger.values()].map((entry) => {
    const netBalancePaise =
      entry.paidPaise - entry.sharePaise + (entry.settledPaidPaise - entry.settledReceivedPaise);
    return {
      ...entry,
      netBalancePaise,
    };
  });

  // Greedy minimum-transaction settlement calculator
  const creditors = memberBalances
    .filter((m) => m.netBalancePaise > 0)
    .map((m) => ({ userId: m.userId, name: m.name, remaining: m.netBalancePaise }))
    .sort((a, b) => b.remaining - a.remaining);

  const debtors = memberBalances
    .filter((m) => m.netBalancePaise < 0)
    .map((m) => ({ userId: m.userId, name: m.name, remaining: Math.abs(m.netBalancePaise) }))
    .sort((a, b) => b.remaining - a.remaining);

  const whoOwesWhom = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const transfer = Math.min(debtors[i].remaining, creditors[j].remaining);
    if (transfer > 0) {
      whoOwesWhom.push({
        fromUserId: debtors[i].userId,
        fromName: debtors[i].name,
        toUserId: creditors[j].userId,
        toName: creditors[j].name,
        amountPaise: transfer,
      });
    }
    debtors[i].remaining -= transfer;
    creditors[j].remaining -= transfer;
    if (debtors[i].remaining === 0) i += 1;
    if (creditors[j].remaining === 0) j += 1;
  }

  const remainingSettlementPaise = whoOwesWhom.reduce((sum, s) => sum + s.amountPaise, 0);

  return {
    totalTripExpensesPaise,
    remainingSettlementPaise,
    memberBalances,
    whoOwesWhom,
  };
}
