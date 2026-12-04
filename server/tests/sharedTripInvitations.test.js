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
  { TripInvitation },
  { SharedExpense },
  { Settlement },
  { AuditLog },
  { resetJoinAttemptTracker },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/socket/socketServer.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/SharedTrip.js'),
  import('../src/models/TripMember.js'),
  import('../src/models/TripInvitation.js'),
  import('../src/models/SharedExpense.js'),
  import('../src/models/Settlement.js'),
  import('../src/models/AuditLog.js'),
  import('../src/services/sharedTripService.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const sharedTripsStore = new Map();
const membersStore = new Map();
const invitationsStore = new Map();
const sharedExpensesStore = new Map();
const settlementsStore = new Map();
const auditLogsStore = [];

const objectId = () => crypto.randomBytes(12).toString('hex');

function normalizeComparable(val) {
  if (val instanceof Date) return val.getTime();
  return val;
}

function evaluateCondition(itemVal, cond) {
  if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date)) {
    if ('$in' in cond) return cond.$in.some((v) => String(v) === String(itemVal));
    if ('$ne' in cond) return String(itemVal) !== String(cond.$ne);
    if ('$gt' in cond) return normalizeComparable(itemVal) > normalizeComparable(cond.$gt);
    if ('$gte' in cond) return normalizeComparable(itemVal) >= normalizeComparable(cond.$gte);
    if ('$lt' in cond) return normalizeComparable(itemVal) < normalizeComparable(cond.$lt);
    if ('$lte' in cond) return normalizeComparable(itemVal) <= normalizeComparable(cond.$lte);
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
    if (isSingle) {
      if (Array.isArray(itemsOrItem)) {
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
        return applyPopulate(list[0] || null);
      }
      return applyPopulate(itemsOrItem);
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
    if (state.limitVal !== null) list = list.slice(0, state.limitVal);
    return list.map(applyPopulate);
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

describe('SpendWise Numeric Invitation Codes & Real-Time Socket.IO Collaboration', () => {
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
        maxMembers: 10,
        status: 'active',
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
    mock.method(SharedTrip, 'find', (filter = {}) => {
      const rows = [...sharedTripsStore.values()].filter((t) => matchesFilter(t, filter));
      return makeChainQuery(rows, false);
    });

    mock.method(TripMember, 'create', async (data) => {
      const payload = Array.isArray(data) ? data[0] : data;
      const rec = {
        _id: objectId(),
        status: 'active',
        ...payload,
        sharedTripId: String(payload.sharedTripId),
        userId: payload.userId ? String(payload.userId) : null,
        joinedAt: payload.joinedAt || new Date(),
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          membersStore.set(this._id, this);
          return this;
        },
      };
      membersStore.set(rec._id, rec);
      return Array.isArray(data) ? [rec] : rec;
    });
    mock.method(TripMember, 'findOne', (filter) => {
      const found = [...membersStore.values()].find((m) => matchesFilter(m, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(TripMember, 'find', (filter = {}) => {
      const rows = [...membersStore.values()].filter((m) => matchesFilter(m, filter));
      return makeChainQuery(rows, false);
    });
    mock.method(TripMember, 'countDocuments', (filter = {}) => {
      const count = [...membersStore.values()].filter((m) => matchesFilter(m, filter)).length;
      return makeChainQuery(count, true);
    });

    mock.method(TripInvitation, 'create', async (data) => {
      const now = new Date();
      const rec = {
        _id: objectId(),
        status: 'ACTIVE',
        codeLength: 6,
        usedBy: null,
        usedAt: null,
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
        ...data,
        sharedTripId: String(data.sharedTripId),
        invitedBy: String(data.invitedBy),
        toJSON() {
          const out = { ...this, id: this._id };
          delete out.codeHash;
          return out;
        },
        async save() {
          this.updatedAt = new Date();
          invitationsStore.set(this._id, this);
          return this;
        },
      };
      invitationsStore.set(rec._id, rec);
      return rec;
    });
    mock.method(TripInvitation, 'findOne', (filter = {}) => {
      const matches = [...invitationsStore.values()].filter((inv) => matchesFilter(inv, filter));
      return makeChainQuery(matches, true);
    });
    mock.method(TripInvitation, 'updateMany', async (filter = {}, update = {}) => {
      const patch = update.$set || update;
      let modifiedCount = 0;
      for (const inv of invitationsStore.values()) {
        if (matchesFilter(inv, filter)) {
          Object.assign(inv, patch, { updatedAt: new Date() });
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });
    mock.method(TripInvitation, 'findOneAndUpdate', (filter = {}, update = {}) => {
      const found = [...invitationsStore.values()].find((inv) => matchesFilter(inv, filter)) || null;
      if (found) {
        const patch = update.$set || update;
        Object.assign(found, patch, { updatedAt: new Date() });
      }
      return makeChainQuery(found, true);
    });

    mock.method(SharedExpense, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        sharedTripId: String(data.sharedTripId),
        paidByUserId: String(data.paidByUserId),
        createdBy: String(data.createdBy),
        isDeleted: false,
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
    mock.method(SharedExpense, 'find', (filter = {}) => {
      const rows = [...sharedExpensesStore.values()].filter((e) => matchesFilter(e, filter));
      return makeChainQuery(rows, false);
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
    mock.method(Settlement, 'find', (filter = {}) => {
      const rows = [...settlementsStore.values()].filter((s) => matchesFilter(s, filter));
      return makeChainQuery(rows, false);
    });

    mock.method(AuditLog, 'create', async (data) => {
      auditLogsStore.push(data);
      return data;
    });
  });

  beforeEach(() => {
    usersStore.clear();
    tokensStore.clear();
    sharedTripsStore.clear();
    membersStore.clear();
    invitationsStore.clear();
    sharedExpensesStore.clear();
    settlementsStore.clear();
    auditLogsStore.length = 0;
    resetJoinAttemptTracker();
  });

  after(() => {
    mock.restoreAll();
  });

  it('generates hashed 6-digit invitation codes, supports regeneration & revocation, and never leaks plaintext in DB', async () => {
    const userA = await registerUser('Swapnil', 'swapnil@example.com');

    const createTripRes = await request(app)
      .post('/api/v1/shared-trips')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Lonavala Weekend',
        destination: 'Lonavala',
        startDate: '2026-12-10',
        endDate: '2026-12-12',
        budgetPaise: 1000000,
      });

    assert.equal(createTripRes.status, 201);
    const tripId = createTripRes.body.data.id;

    // Generate 6-digit numeric invitation code
    const inviteRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/invitations`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ codeLength: 6, expiresInMinutes: 10 });

    assert.equal(inviteRes.status, 201);
    const invitation = inviteRes.body.data;
    const { code } = invitation;
    assert.match(code, /^\d{6}$/);
    assert.equal(invitation.codeLength, 6);
    assert.equal(invitation.status, 'ACTIVE');

    // Ensure DB stores hash only, never plaintext code
    const storedInv = [...invitationsStore.values()].find((i) => i._id === invitation.id);
    assert.ok(storedInv.codeHash);
    assert.notEqual(storedInv.codeHash, code);
    assert.equal(storedInv.code, undefined);

    // Active invitation endpoint returns metadata without plaintext code
    const activeRes = await request(app)
      .get(`/api/v1/shared-trips/${tripId}/invitations/active`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(activeRes.status, 200);
    assert.equal(activeRes.body.data.id, invitation.id);
    assert.equal(activeRes.body.data.code, undefined);

    // Regenerate revokes previous active code
    const regenRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/invitations`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ codeLength: 6 });
    assert.equal(regenRes.status, 201);
    assert.equal(storedInv.status, 'REVOKED');
    const newInviteId = regenRes.body.data.id;
    const newCode = regenRes.body.data.code;
    assert.match(newCode, /^\d{6}$/);

    // Revoke the new invitation explicitly
    const revokeRes = await request(app)
      .delete(`/api/v1/shared-trips/${tripId}/invitations/${newInviteId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(revokeRes.status, 200);
    assert.equal(revokeRes.body.data.status, 'REVOKED');

    // Partner cannot join using revoked code
    const userB = await registerUser('Partner', 'partner@example.com');
    const joinRevoked = await request(app)
      .post('/api/v1/shared-trips/join')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ code: newCode });
    assert.equal(joinRevoked.status, 400);
  });

  it('validates code format, expiry, already-member, single-use redemption, and brute-force lockout', async () => {
    const userA = await registerUser('Swapnil', 'swapnil2@example.com');
    const userB = await registerUser('Partner B', 'partnerb@example.com');
    const userC = await registerUser('Partner C', 'partnerc@example.com');

    const tripRes = await request(app)
      .post('/api/v1/shared-trips')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Goa Trip',
        destination: 'Goa',
        startDate: '2026-12-15',
        endDate: '2026-12-18',
        budgetPaise: 1500000,
      });
    const tripId = tripRes.body.data.id;

    // 1. Invalid format rejected (non-numeric / wrong length)
    const invalidFormat = await request(app)
      .post('/api/v1/shared-trips/join')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ code: '12ab' });
    assert.equal(invalidFormat.status, 422);

    // 2. Expired code rejected
    const expInviteRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/invitations`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ codeLength: 6 });
    const expCode = expInviteRes.body.data.code;
    const expStored = invitationsStore.get(expInviteRes.body.data.id);
    expStored.expiresAt = new Date(Date.now() - 60_000);

    const joinExpired = await request(app)
      .post('/api/v1/shared-trips/join')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ code: expCode });
    assert.equal(joinExpired.status, 400);

    // 3. Valid code generated
    const validInviteRes = await request(app)
      .post(`/api/v1/shared-trips/${tripId}/invitations`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ codeLength: 6 });
    const validCode = validInviteRes.body.data.code;

    // Owner already a member -> 409
    const ownerJoin = await request(app)
      .post('/api/v1/shared-trips/join')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ code: validCode });
    assert.equal(ownerJoin.status, 409);

    // 4. Brute-force lockout after 5 failed attempts for userB
    resetJoinAttemptTracker();
    for (let i = 0; i < 5; i += 1) {
      const badRes = await request(app)
        .post('/api/v1/shared-trips/join')
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({ code: '000000' });
      assert.equal(badRes.status, 400);
    }
    const lockedRes = await request(app)
      .post('/api/v1/shared-trips/join')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ code: validCode });
    assert.equal(lockedRes.status, 429);

    // 5. User C redeems valid code -> succeeds; second attempt fails (single-use)
    const joinSuccess = await request(app)
      .post('/api/v1/shared-trips/join')
      .set('Authorization', `Bearer ${userC.accessToken}`)
      .send({ code: validCode });
    assert.equal(joinSuccess.status, 200);
    assert.equal(joinSuccess.body.data.trip.id, tripId);

    const userD = await registerUser('Partner D', 'partnerd@example.com');
    const reuseRes = await request(app)
      .post('/api/v1/shared-trips/join')
      .set('Authorization', `Bearer ${userD.accessToken}`)
      .send({ code: validCode });
    assert.equal(reuseRes.status, 400);
  });

  it('authenticates Socket.IO rooms, isolates unauthorized users, and syncs expenses & settlements in real time', async () => {
    const httpServer = http.createServer(app);
    initSocketServer(httpServer);

    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const port = httpServer.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    let socketA;
    let socketB;
    let socketC;
    let socketNoAuth;

    try {
      const userA = await registerUser('Swapnil', 'rt_a@example.com');
      const userB = await registerUser('Vaishnavi', 'rt_b@example.com');
      const userC = await registerUser('Outsider', 'rt_c@example.com');

      const tripRes = await request(app)
        .post('/api/v1/shared-trips')
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({
          title: 'Mahabaleshwar',
          destination: 'Mahabaleshwar',
          startDate: '2026-12-20',
          endDate: '2026-12-22',
          budgetPaise: 1200000,
        });
      const tripId = tripRes.body.data.id;

      const invRes = await request(app)
        .post(`/api/v1/shared-trips/${tripId}/invitations`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({ codeLength: 6 });
      const code = invRes.body.data.code;

      const joinRes = await request(app)
        .post('/api/v1/shared-trips/join')
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({ code });
      assert.equal(joinRes.status, 200);

      // Unauthenticated socket should be rejected
      socketNoAuth = createSocketClient(baseUrl, {
        transports: ['websocket'],
        reconnection: false,
      });
      await new Promise((resolve, reject) => {
        socketNoAuth.once('connect', () => reject(new Error('Should not connect without token')));
        socketNoAuth.once('connect_error', (err) => {
          try {
            assert.match(err.message, /Authentication token is required/i);
            resolve();
          } catch (assertErr) {
            reject(assertErr);
          }
        });
      });

      // Authenticated sockets for A, B, and outsider C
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
      socketC = createSocketClient(baseUrl, {
        auth: { token: userC.accessToken },
        transports: ['websocket'],
        reconnection: false,
      });

      await Promise.all([
        waitForSocketEvent(socketA, 'connect'),
        waitForSocketEvent(socketB, 'connect'),
        waitForSocketEvent(socketC, 'connect'),
      ]);

      // Outsider C cannot join authorized trip room
      const cJoinAck = await new Promise((resolve) => {
        socketC.emit('trip:join-room', { sharedTripId: tripId }, resolve);
      });
      assert.equal(cJoinAck.ok, false);

      // Partner A and Partner B join the trip room
      const [aJoinAck, bJoinAck] = await Promise.all([
        new Promise((resolve) => socketA.emit('trip:join-room', { sharedTripId: tripId }, resolve)),
        new Promise((resolve) => socketB.emit('trip:join-room', { sharedTripId: tripId }, resolve)),
      ]);
      assert.equal(aJoinAck.ok, true);
      assert.equal(bJoinAck.ok, true);

      // Partner A adds petrol expense -> Partner B receives expense:created
      const bExpensePromise = waitForSocketEvent(socketB, 'expense:created');
      const petrolRes = await request(app)
        .post(`/api/v1/shared-trips/${tripId}/expenses`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({
          title: 'Petrol',
          totalAmountPaise: 120000,
          paidBy: userA.user.id,
          splitType: 'equal',
          expenseDate: '2026-12-20',
          categoryName: 'Transport',
        });
      assert.equal(petrolRes.status, 201);

      const expenseEvent = await bExpensePromise;
      assert.equal(expenseEvent.sharedTripId, tripId);
      assert.equal(expenseEvent.action, 'CREATED');
      assert.ok(expenseEvent.eventId);
      assert.equal(expenseEvent.data.expense.title, 'Petrol');
      assert.equal(expenseEvent.data.summary.totalTripExpensesPaise, 120000);

      // Partner B records settlement -> Partner A receives settlement:created
      const aSettlementPromise = waitForSocketEvent(socketA, 'settlement:created');
      const settleRes = await request(app)
        .post(`/api/v1/shared-trips/${tripId}/settlements`)
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({
          fromUserId: userB.user.id,
          toUserId: userA.user.id,
          amountPaise: 60000,
          note: 'UPI half split',
        });
      assert.equal(settleRes.status, 201);

      const settleEvent = await aSettlementPromise;
      assert.equal(settleEvent.sharedTripId, tripId);
      assert.equal(settleEvent.action, 'CREATED');
      assert.equal(settleEvent.data.summary.remainingSettlementPaise, 0);
    } finally {
      socketNoAuth?.close();
      socketA?.close();
      socketB?.close();
      socketC?.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });
});
