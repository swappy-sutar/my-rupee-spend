import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';
import request from 'supertest';
import { io as createSocketClient } from '../../client/node_modules/socket.io-client/build/esm/index.js';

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
  { initSocketServer },
  { User },
  { RefreshToken },
  { SharedTrip },
  { TripMember },
  { PartnerConnection },
  { PartnerTransfer },
  { PartnerRepayment },
  { PartnerNotification },
  { Expense },
  { Trip },
  { Category },
  { AuditLog },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/socket/socketServer.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/SharedTrip.js'),
  import('../src/models/TripMember.js'),
  import('../src/models/PartnerConnection.js'),
  import('../src/models/PartnerTransfer.js'),
  import('../src/models/PartnerRepayment.js'),
  import('../src/models/PartnerNotification.js'),
  import('../src/models/Expense.js'),
  import('../src/models/Trip.js'),
  import('../src/models/Category.js'),
  import('../src/models/AuditLog.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const connectionsStore = new Map();
const transfersStore = new Map();
const repaymentsStore = new Map();
const notificationsStore = new Map();
const tripMembersStore = new Map();
const sharedTripsStore = new Map();
const expensesStore = new Map();

const objectId = () => crypto.randomBytes(12).toString('hex');

function normalizeComparable(val) {
  if (val instanceof Date) return val.getTime();
  return val;
}

function evaluateCondition(itemVal, cond) {
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date)) {
    if ('$in' in cond) {
      if (Array.isArray(itemVal)) {
        return itemVal.some((iv) => cond.$in.some((v) => String(v) === String(iv)));
      }
      return cond.$in.some((v) => String(v) === String(itemVal));
    }
    if ('$ne' in cond) return String(itemVal) !== String(cond.$ne);
    if ('$gt' in cond) return normalizeComparable(itemVal) > normalizeComparable(cond.$gt);
    if ('$gte' in cond) return normalizeComparable(itemVal) >= normalizeComparable(cond.$gte);
    if ('$lt' in cond) return normalizeComparable(itemVal) < normalizeComparable(cond.$lt);
    if ('$lte' in cond) return normalizeComparable(itemVal) <= normalizeComparable(cond.$lte);
  }
  if (cond === null) return itemVal === null || itemVal === undefined;
  if (cond instanceof RegExp) return cond.test(String(itemVal || ''));
  if (Array.isArray(itemVal)) return itemVal.some((v) => String(v) === String(cond));
  return String(itemVal) === String(cond);
}

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, cond]) => {
    if (cond === undefined) return true;
    if (key === '$or') return cond.some((sub) => matchesFilter(item, sub));
    if (key === '$and') return cond.every((sub) => matchesFilter(item, sub));
    return evaluateCondition(item[key], cond);
  });
}

function makeChainQuery(itemsOrItem, isSingle = false) {
  const state = { sortSpec: null, limitVal: null, skipVal: 0 };

  const resolve = () => {
    if (isSingle) {
      if (Array.isArray(itemsOrItem)) return itemsOrItem[0] || null;
      return itemsOrItem;
    }
    let list = [...itemsOrItem];
    if (state.sortSpec) {
      const entries = Object.entries(state.sortSpec);
      list.sort((a, b) => {
        for (const [field, dir] of entries) {
          const va = normalizeComparable(a[field]);
          const vb = normalizeComparable(b[field]);
          if (va < vb) return -1 * dir;
          if (va > vb) return 1 * dir;
        }
        return 0;
      });
    }
    if (state.skipVal) list = list.slice(state.skipVal);
    if (state.limitVal !== null) list = list.slice(0, state.limitVal);
    return list;
  };

  return {
    select() {
      return this;
    },
    session() {
      return this;
    },
    sort(spec) {
      state.sortSpec = spec;
      return this;
    },
    skip(n) {
      state.skipVal = n;
      return this;
    },
    limit(n) {
      state.limitVal = n;
      return this;
    },
    populate() {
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

function waitForSocketEvent(socket, eventName, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(eventName, handler);
      reject(new Error(`Timed out waiting for socket event: ${eventName}`));
    }, timeoutMs);

    const handler = (payload) => {
      clearTimeout(timer);
      resolve(payload);
    };
    socket.once(eventName, handler);
  });
}

describe('my₹spend Partner Money Manager', () => {
  before(() => {
    mock.method(User, 'findOne', (filter) => {
      const found = [...usersStore.values()].find((u) => matchesFilter(u, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(User, 'findById', (id) => makeChainQuery(usersStore.get(String(id)) || null, true));
    mock.method(User, 'find', (filter = {}) => {
      const rows = [...usersStore.values()].filter((u) => matchesFilter(u, filter));
      return makeChainQuery(rows, false);
    });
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

    mock.method(SharedTrip, 'findOne', (filter) => {
      const found = [...sharedTripsStore.values()].find((t) => matchesFilter(t, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(SharedTrip, 'find', (filter = {}) => {
      const rows = [...sharedTripsStore.values()].filter((t) => matchesFilter(t, filter));
      return makeChainQuery(rows, false);
    });

    mock.method(TripMember, 'findOne', (filter) => {
      const found = [...tripMembersStore.values()].find((m) => matchesFilter(m, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(TripMember, 'find', (filter = {}) => {
      const rows = [...tripMembersStore.values()].filter((m) => matchesFilter(m, filter));
      return makeChainQuery(rows, false);
    });

    mock.method(PartnerConnection, 'findOne', (filter) => {
      const found = [...connectionsStore.values()].find((c) => matchesFilter(c, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(PartnerConnection, 'find', (filter = {}) => {
      const rows = [...connectionsStore.values()].filter((c) => matchesFilter(c, filter));
      return makeChainQuery(rows, false);
    });
    mock.method(PartnerConnection, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        status: 'active',
        ...data,
        userIds: data.userIds.map(String),
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          connectionsStore.set(this._id, this);
          return this;
        },
      };
      connectionsStore.set(rec._id, rec);
      return rec;
    });

    mock.method(PartnerTransfer, 'create', async (data) => {
      const payload = Array.isArray(data) ? data[0] : data;
      const rec = {
        _id: objectId(),
        currency: 'INR',
        totalRepaidPaise: 0,
        outstandingPaise: 0,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...payload,
        senderId: String(payload.senderId),
        receiverId: String(payload.receiverId),
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          this.updatedAt = new Date();
          transfersStore.set(this._id, this);
          return this;
        },
      };
      transfersStore.set(rec._id, rec);
      return Array.isArray(data) ? [rec] : rec;
    });
    mock.method(PartnerTransfer, 'findOne', (filter = {}) => {
      const found = [...transfersStore.values()].find((t) => matchesFilter(t, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(PartnerTransfer, 'findById', (id) => {
      return makeChainQuery(transfersStore.get(String(id)) || null, true);
    });
    mock.method(PartnerTransfer, 'find', (filter = {}) => {
      const rows = [...transfersStore.values()].filter((t) => matchesFilter(t, filter));
      return makeChainQuery(rows, false);
    });
    mock.method(PartnerTransfer, 'countDocuments', async (filter = {}) => {
      return [...transfersStore.values()].filter((t) => matchesFilter(t, filter)).length;
    });
    mock.method(PartnerTransfer, 'findOneAndUpdate', async (filter = {}, update = {}) => {
      const found = [...transfersStore.values()].find((t) => matchesFilter(t, filter)) || null;
      if (!found) return null;
      if (update.$inc) {
        for (const [k, v] of Object.entries(update.$inc)) {
          found[k] = (found[k] || 0) + v;
        }
      }
      if (update.$set) {
        Object.assign(found, update.$set);
      }
      found.updatedAt = new Date();
      return found;
    });

    mock.method(PartnerRepayment, 'create', async (data) => {
      const payload = Array.isArray(data) ? data[0] : data;
      const rec = {
        _id: objectId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...payload,
        transferId: String(payload.transferId),
        senderId: String(payload.senderId),
        receiverId: String(payload.receiverId),
        recordedBy: String(payload.recordedBy),
        toJSON() {
          return { ...this, id: this._id };
        },
      };
      repaymentsStore.set(rec._id, rec);
      return Array.isArray(data) ? [rec] : rec;
    });
    mock.method(PartnerRepayment, 'findOne', (filter = {}) => {
      const found = [...repaymentsStore.values()].find((r) => matchesFilter(r, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(PartnerRepayment, 'find', (filter = {}) => {
      const rows = [...repaymentsStore.values()].filter((r) => matchesFilter(r, filter));
      return makeChainQuery(rows, false);
    });

    mock.method(PartnerNotification, 'create', async (data) => {
      const payload = Array.isArray(data) ? data[0] : data;
      const rec = {
        _id: objectId(),
        isRead: false,
        readAt: null,
        createdAt: new Date(),
        ...payload,
        userId: String(payload.userId),
        actorId: String(payload.actorId),
        toJSON() {
          return { ...this, id: this._id };
        },
      };
      notificationsStore.set(rec._id, rec);
      return Array.isArray(data) ? [rec] : rec;
    });
    mock.method(PartnerNotification, 'find', (filter = {}) => {
      const rows = [...notificationsStore.values()].filter((n) => matchesFilter(n, filter));
      return makeChainQuery(rows, false);
    });
    mock.method(PartnerNotification, 'countDocuments', async (filter = {}) => {
      return [...notificationsStore.values()].filter((n) => matchesFilter(n, filter)).length;
    });
    mock.method(PartnerNotification, 'findOneAndUpdate', async (filter = {}, update = {}) => {
      const found = [...notificationsStore.values()].find((n) => matchesFilter(n, filter)) || null;
      if (!found) return null;
      Object.assign(found, update.$set || update);
      return found;
    });
    mock.method(PartnerNotification, 'updateMany', async (filter = {}, update = {}) => {
      const patch = update.$set || update;
      for (const n of notificationsStore.values()) {
        if (matchesFilter(n, filter)) Object.assign(n, patch);
      }
      return { modifiedCount: 1 };
    });

    mock.method(Expense, 'find', (filter = {}) => {
      const rows = [...expensesStore.values()].filter((e) => matchesFilter(e, filter));
      return makeChainQuery(rows, false);
    });
    mock.method(Expense, 'countDocuments', async (filter = {}) => {
      return [...expensesStore.values()].filter((e) => matchesFilter(e, filter)).length;
    });
    mock.method(Expense, 'aggregate', async () => []);
    mock.method(Trip, 'find', () => makeChainQuery([], false));
    mock.method(Category, 'find', () => makeChainQuery([], false));
    mock.method(AuditLog, 'create', async (data) => data);
  });

  beforeEach(() => {
    usersStore.clear();
    tokensStore.clear();
    connectionsStore.clear();
    transfersStore.clear();
    repaymentsStore.clear();
    notificationsStore.clear();
    tripMembersStore.clear();
    sharedTripsStore.clear();
    expensesStore.clear();
  });

  after(() => {
    mock.restoreAll();
  });

  it('handles ₹5,000 loan, partial repayments (₹2k + ₹3k), real-time Socket.IO sync, notifications, and does not count loan in Expense', async () => {
    const httpServer = http.createServer(app);
    initSocketServer(httpServer);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}`;

    let socketA;
    let socketB;

    try {
      const userA = await registerUser('Swapnil', 'swapnil_pm@example.com');
      const userB = await registerUser('Vaishnavi', 'vaishnavi_pm@example.com');

      // Connect partners
      const connectRes = await request(app)
        .post('/api/v1/partner-money/partners/connect')
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({ email: 'vaishnavi_pm@example.com' });
      assert.equal(connectRes.status, 201);

      socketA = createSocketClient(baseUrl, {
        auth: { token: userA.accessToken },
        transports: ['websocket'],
        reconnection: false,
      });
      socketB = createSocketClient(baseUrl, {
        auth: { token: userB.accessToken },
        transports: ['websocket'],
        reconnection: false,
      });
      await Promise.all([
        waitForSocketEvent(socketA, 'connect'),
        waitForSocketEvent(socketB, 'connect'),
      ]);

      // Scenario 1 & 2: User A sends ₹5,000 LOAN -> User B receives real-time event + notification
      const bTransferPromise = waitForSocketEvent(socketB, 'partner-money:transfer-created');
      const bNotifPromise = waitForSocketEvent(socketB, 'partner-money:notification');

      const sendRes = await request(app)
        .post('/api/v1/partner-money/transfers')
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({
          receiverId: userB.user.id,
          amountPaise: 500000,
          transferType: 'LOAN',
          purpose: 'Personal expenses',
          paymentMethod: 'upi',
          transferDate: '2026-12-04',
          idempotencyKey: 'loan-5000-key-1',
        });
      assert.equal(sendRes.status, 201);
      const transferId = sendRes.body.data.transfer.id;
      assert.equal(sendRes.body.data.transfer.repaymentStatus, 'PENDING');
      assert.equal(sendRes.body.data.transfer.outstandingPaise, 500000);

      const bTransferEvent = await bTransferPromise;
      const bNotifEvent = await bNotifPromise;
      assert.equal(bTransferEvent.data.transfer.id, transferId);
      assert.equal(bTransferEvent.data.transfer.direction, 'RECEIVED');
      assert.match(bNotifEvent.data.notification.message, /sent you/i);

      // Duplicate submission with same idempotencyKey returns existing transfer without duplicating
      const dupSendRes = await request(app)
        .post('/api/v1/partner-money/transfers')
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({
          receiverId: userB.user.id,
          amountPaise: 500000,
          transferType: 'LOAN',
          purpose: 'Personal expenses',
          paymentMethod: 'upi',
          transferDate: '2026-12-04',
          idempotencyKey: 'loan-5000-key-1',
        });
      assert.equal(dupSendRes.status, 201);
      assert.equal(dupSendRes.body.data.transfer.id, transferId);
      assert.equal(transfersStore.size, 1);

      // Scenario 10: Loan principal must NOT exist in ordinary Expense collection
      const expensesRes = await request(app)
        .get('/api/v1/expenses')
        .set('Authorization', `Bearer ${userA.accessToken}`);
      assert.equal(expensesRes.status, 200);
      assert.equal(expensesRes.body.data.length, 0);

      // Scenario 3, 4, 5: Partner returns ₹2,000 -> PARTIALLY_REPAID, ₹3,000 outstanding
      const aBalancePromise = waitForSocketEvent(socketA, 'partner-money:balance-updated');
      const repay1Res = await request(app)
        .post(`/api/v1/partner-money/transfers/${transferId}/repayments`)
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({
          amountPaise: 200000,
          paymentMethod: 'upi',
          repaymentDate: '2026-12-05',
          notes: 'First repayment',
          idempotencyKey: 'repay-1',
        });
      assert.equal(repay1Res.status, 201);
      assert.equal(repay1Res.body.data.transfer.totalRepaidPaise, 200000);
      assert.equal(repay1Res.body.data.transfer.outstandingPaise, 300000);
      assert.equal(repay1Res.body.data.transfer.repaymentStatus, 'PARTIALLY_REPAID');

      const aBalEvent = await aBalancePromise;
      assert.equal(aBalEvent.data.balances.outstandingReceivablePaise, 300000);

      // Overpayment (> ₹3,000) must be rejected
      const overpayRes = await request(app)
        .post(`/api/v1/partner-money/transfers/${transferId}/repayments`)
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({
          amountPaise: 350000,
          paymentMethod: 'upi',
          repaymentDate: '2026-12-06',
        });
      assert.equal(overpayRes.status, 400);

      // Scenario 6, 7, 8: Partner returns remaining ₹3,000 -> REPAID, ₹0 outstanding
      const repay2Res = await request(app)
        .post(`/api/v1/partner-money/transfers/${transferId}/repayments`)
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({
          amountPaise: 300000,
          paymentMethod: 'upi',
          repaymentDate: '2026-12-07',
          notes: 'Final repayment',
        });
      assert.equal(repay2Res.status, 201);
      assert.equal(repay2Res.body.data.transfer.totalRepaidPaise, 500000);
      assert.equal(repay2Res.body.data.transfer.outstandingPaise, 0);
      assert.equal(repay2Res.body.data.transfer.repaymentStatus, 'REPAID');

      // Both dashboards reflect REPAID and 0 outstanding
      const [dashA, dashB] = await Promise.all([
        request(app)
          .get('/api/v1/partner-money/dashboard')
          .set('Authorization', `Bearer ${userA.accessToken}`),
        request(app)
          .get('/api/v1/partner-money/dashboard')
          .set('Authorization', `Bearer ${userB.accessToken}`),
      ]);
      assert.equal(dashA.body.data.summary.outstandingReceivablePaise, 0);
      assert.equal(dashB.body.data.summary.outstandingPayablePaise, 0);
    } finally {
      socketA?.close();
      socketB?.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });

  it('enforces Gift, Support, Cancel, Unauthorized access, and Concurrent repayment guards', async () => {
    const userA = await registerUser('Swapnil', 'swapnil_sec@example.com');
    const userB = await registerUser('Vaishnavi', 'vaishnavi_sec@example.com');
    const outsider = await registerUser('Outsider', 'outsider_sec@example.com');

    // Unconnected outsider cannot send money
    const unauthSend = await request(app)
      .post('/api/v1/partner-money/transfers')
      .set('Authorization', `Bearer ${outsider.accessToken}`)
      .send({
        receiverId: userB.user.id,
        amountPaise: 100000,
        transferType: 'LOAN',
        purpose: 'Unauthorized',
        paymentMethod: 'upi',
      });
    assert.equal(unauthSend.status, 403);

    await request(app)
      .post('/api/v1/partner-money/partners/connect')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ email: 'vaishnavi_sec@example.com' });

    // GIFT transfer -> NOT_APPLICABLE, repayment rejected
    const giftRes = await request(app)
      .post('/api/v1/partner-money/transfers')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        receiverId: userB.user.id,
        amountPaise: 200000,
        transferType: 'GIFT',
        purpose: 'Birthday gift',
        paymentMethod: 'upi',
      });
    assert.equal(giftRes.status, 201);
    assert.equal(giftRes.body.data.transfer.repaymentStatus, 'NOT_APPLICABLE');
    assert.equal(giftRes.body.data.transfer.outstandingPaise, 0);

    const giftRepayRes = await request(app)
      .post(`/api/v1/partner-money/transfers/${giftRes.body.data.transfer.id}/repayments`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ amountPaise: 50000, paymentMethod: 'upi' });
    assert.equal(giftRepayRes.status, 400);

    // SUPPORT transfer allows voluntary return
    const supportRes = await request(app)
      .post('/api/v1/partner-money/transfers')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        receiverId: userB.user.id,
        amountPaise: 300000,
        transferType: 'SUPPORT',
        purpose: 'Medical support',
        paymentMethod: 'bank_transfer',
      });
    assert.equal(supportRes.status, 201);

    const supportRepay = await request(app)
      .post(`/api/v1/partner-money/transfers/${supportRes.body.data.transfer.id}/repayments`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ amountPaise: 100000, paymentMethod: 'upi' });
    assert.equal(supportRepay.status, 201);
    assert.equal(supportRepay.body.data.transfer.repaymentStatus, 'PARTIALLY_REPAID');

    // Outsider cannot view or repay A<->B transfer
    const outsiderView = await request(app)
      .get(`/api/v1/partner-money/transfers/${supportRes.body.data.transfer.id}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    assert.equal(outsiderView.status, 403);

    // Concurrent repayments on ₹5,000 loan: two simultaneous ₹3,000 repayments -> one succeeds, one fails
    const loanRes = await request(app)
      .post('/api/v1/partner-money/transfers')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        receiverId: userB.user.id,
        amountPaise: 500000,
        transferType: 'LOAN',
        purpose: 'Concurrent test',
        paymentMethod: 'upi',
      });
    const loanId = loanRes.body.data.transfer.id;

    const [r1, r2] = await Promise.all([
      request(app)
        .post(`/api/v1/partner-money/transfers/${loanId}/repayments`)
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({ amountPaise: 300000, paymentMethod: 'upi' }),
      request(app)
        .post(`/api/v1/partner-money/transfers/${loanId}/repayments`)
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({ amountPaise: 300000, paymentMethod: 'upi' }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 400]);

    // Cancel transfer works when 0 repaid, fails on loan with repayments
    const cancelFail = await request(app)
      .post(`/api/v1/partner-money/transfers/${loanId}/cancel`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ reason: 'Test' });
    assert.equal(cancelFail.status, 400);

    const freshLoan = await request(app)
      .post('/api/v1/partner-money/transfers')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        receiverId: userB.user.id,
        amountPaise: 100000,
        transferType: 'LOAN',
        purpose: 'To cancel',
        paymentMethod: 'cash',
      });
    const cancelOk = await request(app)
      .post(`/api/v1/partner-money/transfers/${freshLoan.body.data.transfer.id}/cancel`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ reason: 'Mistaken entry' });
    assert.equal(cancelOk.status, 200);
    assert.equal(cancelOk.body.data.transfer.repaymentStatus, 'CANCELLED');
  });

  it('computes accurate historical Monthly & Yearly Reports using transfer and repayment dates', async () => {
    const userA = await registerUser('Swapnil', 'swapnil_rep@example.com');
    const userB = await registerUser('Vaishnavi', 'vaishnavi_rep@example.com');

    await request(app)
      .post('/api/v1/partner-money/partners/connect')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ email: 'vaishnavi_rep@example.com' });

    // November 2026: Send ₹10,000 LOAN
    const novLoan = await request(app)
      .post('/api/v1/partner-money/transfers')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        receiverId: userB.user.id,
        amountPaise: 1000000,
        transferType: 'LOAN',
        purpose: 'Nov Loan',
        paymentMethod: 'upi',
        transferDate: '2026-11-15',
      });

    // December 2026: Send ₹5,000 LOAN + Repay ₹7,000 on Nov loan
    await request(app)
      .post('/api/v1/partner-money/transfers')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        receiverId: userB.user.id,
        amountPaise: 500000,
        transferType: 'LOAN',
        purpose: 'Dec Loan',
        paymentMethod: 'upi',
        transferDate: '2026-12-02',
      });

    await request(app)
      .post(`/api/v1/partner-money/transfers/${novLoan.body.data.transfer.id}/repayments`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({
        amountPaise: 700000,
        paymentMethod: 'upi',
        repaymentDate: '2026-12-10',
      });

    // November 2026 historical report must show ₹10,000 outstanding as of Nov 30 (before Dec repayment!)
    const novReport = await request(app)
      .get('/api/v1/partner-money/reports/monthly?year=2026&month=11')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(novReport.status, 200);
    assert.equal(novReport.body.data.totalMoneySentPaise, 1000000);
    assert.equal(novReport.body.data.totalMoneyReceivedBackPaise, 0);
    assert.equal(novReport.body.data.totalOutstandingPaise, 1000000);

    // December 2026 report: Sent ₹5,000, Received back ₹7,000, Historical outstanding as of Dec 31 = ₹8,000
    const decReport = await request(app)
      .get('/api/v1/partner-money/reports/monthly?year=2026&month=12')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(decReport.status, 200);
    assert.equal(decReport.body.data.totalMoneySentPaise, 500000);
    assert.equal(decReport.body.data.totalMoneyReceivedBackPaise, 700000);
    assert.equal(decReport.body.data.totalOutstandingPaise, 800000);

    // Yearly 2026 report
    const yearReport = await request(app)
      .get('/api/v1/partner-money/reports/yearly?year=2026')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(yearReport.status, 200);
    assert.equal(yearReport.body.data.totalMoneySentPaise, 1500000);
    assert.equal(yearReport.body.data.totalMoneyReceivedBackPaise, 700000);
    assert.equal(yearReport.body.data.months.length, 12);
  });
});
