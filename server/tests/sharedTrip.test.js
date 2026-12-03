import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, beforeEach, describe, it, mock } from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.API_PREFIX = '/api/v1';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/spendwise_test';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_min_32_characters';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_min_32_characters';
process.env.BCRYPT_SALT_ROUNDS = '10';

const [
  { default: app },
  { User },
  { RefreshToken },
  { SharedTrip },
  { TripMember },
  { SharedExpense },
  { Settlement },
  { AuditLog },
  { computeSplits },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/SharedTrip.js'),
  import('../src/models/TripMember.js'),
  import('../src/models/SharedExpense.js'),
  import('../src/models/Settlement.js'),
  import('../src/models/AuditLog.js'),
  import('../src/utils/splitCalculator.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const sharedTripsStore = new Map();
const membersStore = new Map();
const sharedExpensesStore = new Map();
const settlementsStore = new Map();
const auditLogsStore = [];

const objectId = () => crypto.randomBytes(12).toString('hex');

function evaluateCondition(itemVal, cond) {
  if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
    if ('$in' in cond) return cond.$in.some((v) => String(v) === String(itemVal));
  }
  if (cond === null) return itemVal === null || itemVal === undefined;
  return String(itemVal) === String(cond);
}

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, cond]) => {
    if (cond === undefined) return true;
    return evaluateCondition(item[key], cond);
  });
}

function makeChainQuery(itemsOrItem, isSingle = false) {
  const state = { sortSpec: null, limitVal: null, populates: [] };

  const applyPopulate = (doc) => {
    if (!doc) return null;
    const cloned = { ...doc, save: doc.save, toJSON: doc.toJSON };
    for (const pop of state.populates) {
      if (pop === 'userId' && cloned.userId) {
        const u = usersStore.get(String(cloned.userId));
        if (u) cloned.userId = { id: u._id, _id: u._id, name: u.name, email: u.email };
      }
    }
    return cloned;
  };

  const resolve = () => {
    if (isSingle) return applyPopulate(itemsOrItem);
    let list = [...itemsOrItem];
    if (state.sortSpec) {
      const entries = Object.entries(state.sortSpec);
      list.sort((a, b) => {
        for (const [field, dir] of entries) {
          const va = a[field] instanceof Date ? a[field].getTime() : a[field];
          const vb = b[field] instanceof Date ? b[field].getTime() : b[field];
          if (va < vb) return -1 * dir;
          if (va > vb) return 1 * dir;
        }
        return 0;
      });
    }
    if (state.limitVal !== null) list = list.slice(0, state.limitVal);
    return list.map(applyPopulate);
  };

  return {
    select() {
      return this;
    },
    sort(spec) {
      state.sortSpec = spec;
      return this;
    },
    limit(n) {
      state.limitVal = n;
      return this;
    },
    populate(field) {
      state.populates.push(field);
      return this;
    },
    lean() {
      return Promise.resolve(resolve());
    },
    then(onFulfilled, onRejected) {
      return Promise.resolve(resolve()).then(onFulfilled, onRejected);
    },
  };
}

async function registerUser(name, email) {
  const res = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    password: 'Password123',
    timezone: 'Asia/Kolkata',
  });
  return res.body.data;
}

describe('SpendWise Shared Trips & Couple Expense Management', () => {
  before(() => {
    mock.method(User, 'findOne', (filter) => {
      const found = [...usersStore.values()].find((u) => matchesFilter(u, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(User, 'findById', (id) => makeChainQuery(usersStore.get(String(id)) || null, true));
    mock.method(User, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        email: data.email.toLowerCase(),
        defaultCurrency: 'INR',
        timezone: data.timezone || 'Asia/Kolkata',
        tokenVersion: 0,
        isActive: true,
        toJSON() {
          return {
            id: this._id,
            name: this.name,
            email: this.email,
            defaultCurrency: this.defaultCurrency,
            timezone: this.timezone,
            tokenVersion: this.tokenVersion,
            isActive: this.isActive,
          };
        },
      };
      usersStore.set(rec._id, rec);
      return rec;
    });

    mock.method(RefreshToken, 'create', async (data) => {
      const rec = { ...data, _id: objectId(), isRevoked: false };
      tokensStore.set(rec.tokenHash, rec);
      return rec;
    });

    mock.method(SharedTrip, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        createdBy: String(data.createdBy),
        isDeleted: false,
        toJSON() {
          const out = { ...this, id: this._id };
          delete out.inviteTokenHash;
          return out;
        },
        async save() {
          sharedTripsStore.set(this._id, this);
          return this;
        },
      };
      sharedTripsStore.set(rec._id, rec);
      return rec;
    });
    mock.method(SharedTrip, 'findOne', (filter) => {
      const found = [...sharedTripsStore.values()].find((t) => matchesFilter(t, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(SharedTrip, 'find', (filter) => {
      const list = [...sharedTripsStore.values()].filter((t) => matchesFilter(t, filter));
      return makeChainQuery(list, false);
    });

    mock.method(TripMember, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        sharedTripId: String(data.sharedTripId),
        userId: String(data.userId),
        invitedBy: String(data.invitedBy),
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          membersStore.set(this._id, this);
          return this;
        },
      };
      membersStore.set(rec._id, rec);
      return rec;
    });
    mock.method(TripMember, 'findOne', (filter) => {
      const found = [...membersStore.values()].find((m) => matchesFilter(m, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(TripMember, 'find', (filter) => {
      const list = [...membersStore.values()].filter((m) => matchesFilter(m, filter));
      return makeChainQuery(list, false);
    });

    mock.method(SharedExpense, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        sharedTripId: String(data.sharedTripId),
        paidBy: String(data.paidBy),
        createdBy: String(data.createdBy),
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          sharedExpensesStore.set(this._id, this);
          return this;
        },
      };
      sharedExpensesStore.set(rec._id, rec);
      return rec;
    });
    mock.method(SharedExpense, 'findOne', (filter) => {
      const found = [...sharedExpensesStore.values()].find((e) => matchesFilter(e, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(SharedExpense, 'find', (filter) => {
      const list = [...sharedExpensesStore.values()].filter((e) => matchesFilter(e, filter));
      return makeChainQuery(list, false);
    });

    mock.method(Settlement, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        sharedTripId: String(data.sharedTripId),
        fromUserId: String(data.fromUserId),
        toUserId: String(data.toUserId),
        createdBy: String(data.createdBy),
        isDeleted: false,
        createdAt: new Date(),
        toJSON() {
          return { ...this, id: this._id };
        },
      };
      settlementsStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Settlement, 'findOne', (filter) => {
      const found = [...settlementsStore.values()].find((s) => matchesFilter(s, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Settlement, 'find', (filter) => {
      const list = [...settlementsStore.values()].filter((s) => matchesFilter(s, filter));
      return makeChainQuery(list, false);
    });

    mock.method(AuditLog, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        createdAt: new Date(),
        toJSON() {
          return { ...this, id: this._id };
        },
      };
      auditLogsStore.push(rec);
      return rec;
    });
    mock.method(AuditLog, 'find', (filter) => {
      const list = auditLogsStore.filter((a) => matchesFilter(a, filter));
      return makeChainQuery(list, false);
    });
  });

  after(() => {
    mock.restoreAll();
  });

  beforeEach(() => {
    usersStore.clear();
    tokensStore.clear();
    sharedTripsStore.clear();
    membersStore.clear();
    sharedExpensesStore.clear();
    settlementsStore.clear();
    auditLogsStore.length = 0;
  });

  it('allocates odd paise deterministically in equal and percentage splits', () => {
    const equalOdd = computeSplits({
      totalAmountPaise: 101,
      splitType: 'equal',
      participantIds: ['u1', 'u2'],
    });
    assert.equal(equalOdd.reduce((s, x) => s + x.amountPaise, 0), 101);
    assert.deepEqual(
      equalOdd.map((s) => s.amountPaise),
      [51, 50]
    );

    const pctOdd = computeSplits({
      totalAmountPaise: 1000,
      splitType: 'percentage',
      participantIds: ['u1', 'u2'],
      splitInputs: [
        { userId: 'u1', percentage: 33.33 },
        { userId: 'u2', percentage: 66.67 },
      ],
    });
    assert.equal(pctOdd.reduce((s, x) => s + x.amountPaise, 0), 1000);
    assert.deepEqual(
      pctOdd.map((s) => s.amountPaise),
      [333, 667]
    );
  });

  it('handles couple invite, unequal contributions (₹6k + ₹4k = ₹10k), and exact ₹1k settlement', async () => {
    const swapnil = await registerUser('Swapnil', 'swapnil@example.com');
    const partner = await registerUser('Partner', 'partner@example.com');
    const outsider = await registerUser('Outsider', 'outsider@example.com');

    // Swapnil creates shared trip & invites partner
    const tripRes = await request(app)
      .post('/api/v1/shared-trips')
      .set('Authorization', `Bearer ${swapnil.accessToken}`)
      .send({
        title: 'Goa Couple Trip',
        destination: 'Goa',
        startDate: '2026-12-10T00:00:00.000Z',
        endDate: '2026-12-14T00:00:00.000Z',
        budgetPaise: 1000000,
        partnerEmail: 'partner@example.com',
      });
    assert.equal(tripRes.status, 201);
    const tripId = tripRes.body.data.id;

    // Pending partner cannot view dashboard before accepting
    const preAcceptGet = await request(app)
      .get(`/api/v1/shared-trips/${tripId}`)
      .set('Authorization', `Bearer ${partner.accessToken}`);
    assert.equal(preAcceptGet.status, 403);

    // Partner accepts invitation
    const acceptRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/invitations/respond`)
      .set('Authorization', `Bearer ${partner.accessToken}`)
      .send({ action: 'accept' });
    assert.equal(acceptRes.status, 200);

    // Outsider is blocked from accessing shared trip
    const outsiderGet = await request(app)
      .get(`/api/v1/shared-trips/${tripId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    assert.equal(outsiderGet.status, 403);

    // Log ₹10,000 expense where Swapnil paid ₹6,000 & Partner paid ₹4,000, split equally 50/50
    const expRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${swapnil.accessToken}`)
      .send({
        title: 'Resort & Flights Package',
        totalAmountPaise: 1000000,
        contributions: [
          { userId: swapnil.user.id, amountPaise: 600000 },
          { userId: partner.user.id, amountPaise: 400000 },
        ],
        splitType: 'equal',
      });
    assert.equal(expRes.status, 201);

    const dashRes = await request(app)
      .get(`/api/v1/shared-trips/${tripId}`)
      .set('Authorization', `Bearer ${partner.accessToken}`);
    assert.equal(dashRes.status, 200);
    const { summary } = dashRes.body.data;
    assert.equal(summary.totalTripExpensesPaise, 1000000);
    assert.equal(summary.remainingSettlementPaise, 100000);
    assert.equal(summary.whoOwesWhom.length, 1);
    assert.equal(summary.whoOwesWhom[0].fromUserId, partner.user.id);
    assert.equal(summary.whoOwesWhom[0].toUserId, swapnil.user.id);
    assert.equal(summary.whoOwesWhom[0].amountPaise, 100000);

    // Prevent over-settlement (> ₹1,000)
    const overSettle = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/settlements`)
      .set('Authorization', `Bearer ${partner.accessToken}`)
      .send({
        fromUserId: partner.user.id,
        toUserId: swapnil.user.id,
        amountPaise: 150000,
        method: 'upi',
      });
    assert.equal(overSettle.status, 400);

    // Record ₹1,000 settlement with idempotency key
    const idemKey = 'settle_goa_1000_unique_key';
    const settleRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/settlements`)
      .set('Authorization', `Bearer ${partner.accessToken}`)
      .set('X-Idempotency-Key', idemKey)
      .send({
        fromUserId: partner.user.id,
        toUserId: swapnil.user.id,
        amountPaise: 100000,
        method: 'upi',
        note: 'GPay settled',
      });
    assert.equal(settleRes.status, 201);

    // Duplicate settlement with same idempotency key rejected (409)
    const dupSettle = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/settlements`)
      .set('Authorization', `Bearer ${partner.accessToken}`)
      .set('X-Idempotency-Key', idemKey)
      .send({
        fromUserId: partner.user.id,
        toUserId: swapnil.user.id,
        amountPaise: 100000,
        method: 'upi',
      });
    assert.equal(dupSettle.status, 409);

    // Remaining settlement is now 0
    const afterSettleDash = await request(app)
      .get(`/api/v1/shared-trips/${tripId}`)
      .set('Authorization', `Bearer ${swapnil.accessToken}`);
    assert.equal(afterSettleDash.body.data.summary.remainingSettlementPaise, 0);
    assert.equal(afterSettleDash.body.data.summary.whoOwesWhom.length, 0);
    assert.ok(afterSettleDash.body.data.auditLogs.length >= 4);
  });

  it('handles invite link join, custom splits, refunds, multiple expenses, and member permissions', async () => {
    const owner = await registerUser('Owner', 'owner@example.com');
    const partner = await registerUser('Partner', 'partner2@example.com');

    const tripId = (
      await request(app)
        .post('/api/v1/shared-trips')
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({
          title: 'Munnar Drive',
          destination: 'Munnar',
          startDate: '2026-12-18T00:00:00.000Z',
          endDate: '2026-12-20T00:00:00.000Z',
        })
    ).body.data.id;

    // Generate secure invite link token & partner joins
    const linkRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/invite`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ generateLink: true });
    assert.equal(linkRes.status, 200);
    const inviteToken = linkRes.body.data.inviteToken;
    assert.ok(inviteToken);

    const joinRes = await request(app)
      .post(`/api/v1/shared-trips/join/${inviteToken}`)
      .set('Authorization', `Bearer ${partner.accessToken}`);
    assert.equal(joinRes.status, 200);

    // Expense 1: Custom percentage split (70% owner / 30% partner) on ₹1,000 paid by owner
    const pctRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        title: 'Hotel Booking',
        totalAmountPaise: 100000,
        paidBy: owner.user.id,
        splitType: 'percentage',
        splits: [
          { userId: owner.user.id, percentage: 70 },
          { userId: partner.user.id, percentage: 30 },
        ],
      });
    assert.equal(pctRes.status, 201);
    const ownerExpId = pctRes.body.data.id;

    // Partner cannot delete owner's expense (403)
    const partnerDelOwnerExp = await request(app)
      .delete(`/api/v1/shared-trips/${tripId}/expenses/${ownerExpId}`)
      .set('Authorization', `Bearer ${partner.accessToken}`);
    assert.equal(partnerDelOwnerExp.status, 403);

    // Expense 2: Custom fixed split on ₹500 paid by partner (₹400 owner / ₹100 partner)
    const fixedRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${partner.accessToken}`)
      .send({
        title: 'Cafe & Snacks',
        totalAmountPaise: 50000,
        paidBy: partner.user.id,
        splitType: 'fixed',
        splits: [
          { userId: owner.user.id, amountPaise: 40000 },
          { userId: partner.user.id, amountPaise: 10000 },
        ],
      });
    assert.equal(fixedRes.status, 201);

    // Expense 3: Refund of ₹200 received by owner, split equally (₹100 each)
    const refundRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        title: 'Hotel Deposit Refund',
        totalAmountPaise: 20000,
        paidBy: owner.user.id,
        splitType: 'equal',
        isRefund: true,
      });
    assert.equal(refundRes.status, 201);

    // Net math check:
    // Total trip expenses = 100000 + 50000 - 20000 = 130000 (₹1,300)
    // Owner paid = 100000 - 20000 = 80000; Owner share = 70000 + 40000 - 10000 = 100000 => net = -20000 (owes ₹200)
    // Partner paid = 50000; Partner share = 30000 + 10000 - 10000 = 30000 => net = +20000 (gets ₹200)
    const dash = (
      await request(app)
        .get(`/api/v1/shared-trips/${tripId}`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
    ).body.data;

    assert.equal(dash.summary.totalTripExpensesPaise, 130000);
    assert.equal(dash.summary.remainingSettlementPaise, 20000);
    assert.equal(dash.summary.whoOwesWhom[0].fromUserId, owner.user.id);
    assert.equal(dash.summary.whoOwesWhom[0].toUserId, partner.user.id);
    assert.equal(dash.summary.whoOwesWhom[0].amountPaise, 20000);

    // Non-owner partner cannot delete the shared trip
    const partnerDelTrip = await request(app)
      .delete(`/api/v1/shared-trips/${tripId}`)
      .set('Authorization', `Bearer ${partner.accessToken}`);
    assert.equal(partnerDelTrip.status, 403);
  });
});
