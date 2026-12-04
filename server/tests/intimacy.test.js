import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';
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
process.env.INTIMACY_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

const [
  { default: app },
  { initSocketServer },
  { User },
  { PartnerConnection },
  { IntimacyRecord },
  { IntimacyConsent },
  { IntimacyAuditLog },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/socket/socketServer.js'),
  import('../src/models/User.js'),
  import('../src/models/PartnerConnection.js'),
  import('../src/models/IntimacyRecord.js'),
  import('../src/models/IntimacyConsent.js'),
  import('../src/models/IntimacyAuditLog.js'),
]);

const usersStore = new Map();
const connectionsStore = new Map();
const recordsStore = new Map();
const consentsStore = new Map();
const auditLogsStore = new Map();

const objectId = () => crypto.randomBytes(12).toString('hex');

function normalizeComparable(val) {
  if (val instanceof Date) return val.getTime();
  return val;
}

function evaluateCondition(itemVal, cond) {
  if (
    cond &&
    typeof cond === 'object' &&
    !Array.isArray(cond) &&
    !(cond instanceof Date) &&
    !(cond instanceof mongoose.Types.ObjectId) &&
    !(cond instanceof RegExp)
  ) {
    if ('$in' in cond) {
      const matchedIn = Array.isArray(itemVal)
        ? itemVal.some((iv) => cond.$in.some((v) => String(v) === String(iv)))
        : cond.$in.some((v) => String(v) === String(itemVal));
      if (!matchedIn) return false;
    }
    if ('$ne' in cond && String(itemVal) === String(cond.$ne)) return false;
    if ('$gt' in cond && !(normalizeComparable(itemVal) > normalizeComparable(cond.$gt))) return false;
    if ('$gte' in cond && !(normalizeComparable(itemVal) >= normalizeComparable(cond.$gte))) return false;
    if ('$lt' in cond && !(normalizeComparable(itemVal) < normalizeComparable(cond.$lt))) return false;
    if ('$lte' in cond && !(normalizeComparable(itemVal) <= normalizeComparable(cond.$lte))) return false;
    return true;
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

  const query = {
    select() {
      return query;
    },
    sort(spec) {
      state.sortSpec = spec;
      return query;
    },
    skip(n) {
      state.skipVal = n;
      return query;
    },
    limit(n) {
      state.limitVal = n;
      return query;
    },
    lean() {
      return Promise.resolve(resolve());
    },
    then(onFulfilled, onRejected) {
      return Promise.resolve(resolve()).then(onFulfilled, onRejected);
    },
  };
  return query;
}

function wrapDoc(store, data) {
  const doc = {
    ...data,
    toObject() {
      return { ...this };
    },
    async save() {
      this.updatedAt = new Date();
      store.set(String(this._id), this);
      return this;
    },
    async deleteOne() {
      store.delete(String(this._id));
      return { deletedCount: 1 };
    },
  };
  return doc;
}

function installMocks() {
  mock.method(User, 'findById', (id) => {
    const u = usersStore.get(String(id)) || null;
    return makeChainQuery(u, true);
  });
  mock.method(User, 'findOne', (filter = {}) => {
    const item = Array.from(usersStore.values()).find((u) => matchesFilter(u, filter)) || null;
    return makeChainQuery(item, true);
  });
  mock.method(User, 'find', (filter = {}) => {
    const list = Array.from(usersStore.values()).filter((u) => matchesFilter(u, filter));
    return makeChainQuery(list, false);
  });

  mock.method(PartnerConnection, 'find', (filter = {}) => {
    const list = Array.from(connectionsStore.values()).filter((c) => matchesFilter(c, filter));
    return makeChainQuery(list, false);
  });
  mock.method(PartnerConnection, 'findOne', (filter = {}) => {
    const item = Array.from(connectionsStore.values()).find((c) => matchesFilter(c, filter)) || null;
    return makeChainQuery(item, true);
  });

  mock.method(IntimacyRecord, 'create', async (payload) => {
    const now = new Date();
    const id = objectId();
    const doc = wrapDoc(recordsStore, {
      ...payload,
      _id: id,
      id,
      createdAt: now,
      updatedAt: now,
    });
    recordsStore.set(id, doc);
    return doc;
  });
  mock.method(IntimacyRecord, 'find', (filter = {}) => {
    const list = Array.from(recordsStore.values()).filter((r) => matchesFilter(r, filter));
    return makeChainQuery(list, false);
  });
  mock.method(IntimacyRecord, 'findById', (id) => {
    const doc = recordsStore.get(String(id)) || null;
    return makeChainQuery(doc, true);
  });
  mock.method(IntimacyRecord, 'deleteMany', async (filter = {}) => {
    let deletedCount = 0;
    for (const [key, item] of recordsStore.entries()) {
      if (matchesFilter(item, filter)) {
        recordsStore.delete(key);
        deletedCount += 1;
      }
    }
    return { deletedCount };
  });

  mock.method(IntimacyConsent, 'findOne', (filter = {}) => {
    const item = Array.from(consentsStore.values()).find((c) => matchesFilter(c, filter)) || null;
    return makeChainQuery(item, true);
  });
  mock.method(IntimacyConsent, 'find', (filter = {}) => {
    const list = Array.from(consentsStore.values()).filter((c) => matchesFilter(c, filter));
    return makeChainQuery(list, false);
  });
  // Allow `new IntimacyConsent(...)` in service via prototype save hook
  mock.method(IntimacyConsent.prototype, 'save', async function saveConsent() {
    const id = String(this._id || objectId());
    this._id = id;
    const plain = {
      _id: id,
      id,
      pairKey: this.pairKey,
      userIds: this.userIds.map(String),
      consents: this.consents.map((c) => ({
        userId: String(c.userId),
        enabled: Boolean(c.enabled),
        enabledAt: c.enabledAt || null,
        revokedAt: c.revokedAt || null,
      })),
      retentionPolicy: this.retentionPolicy || 'revoke_access_immediately',
      createdAt: this.createdAt || new Date(),
      updatedAt: new Date(),
    };
    const wrapped = wrapDoc(consentsStore, plain);
    consentsStore.set(id, wrapped);
    return wrapped;
  });

  mock.method(IntimacyAuditLog, 'create', async (payload) => {
    const id = objectId();
    const entry = {
      ...payload,
      _id: id,
      id,
      createdAt: new Date(),
    };
    auditLogsStore.set(id, entry);
    return entry;
  });
  mock.method(IntimacyAuditLog, 'find', (filter = {}) => {
    const list = Array.from(auditLogsStore.values()).filter((a) => matchesFilter(a, filter));
    return makeChainQuery(list, false);
  });
}

async function seedUser({ name, email }) {
  const id = objectId();
  const user = {
    _id: id,
    id,
    name,
    email,
    tokenVersion: 0,
    isActive: true,
    timezone: 'Asia/Kolkata',
    toJSON() {
      return {
        id: this.id,
        name: this.name,
        email: this.email,
        tokenVersion: this.tokenVersion,
        isActive: this.isActive,
        timezone: this.timezone,
      };
    },
  };
  usersStore.set(id, user);
  const { signAccessToken } = await import('../src/utils/token.js');
  const token = signAccessToken(user);
  return { user, token };
}

function seedPartnerConnection(userAId, userBId) {
  const pairKey = [String(userAId), String(userBId)].sort().join(':');
  const id = objectId();
  const conn = {
    _id: id,
    id,
    pairKey,
    userIds: [String(userAId), String(userBId)],
    initiatedBy: String(userAId),
    status: 'active',
  };
  connectionsStore.set(id, conn);
  return conn;
}

describe('Private Intimacy Tracker API & Security', () => {
  let httpServer;
  let baseUrl;
  let owner;
  let partner;
  let outsider;

  before(async () => {
    installMocks();
    httpServer = http.createServer(app);
    initSocketServer(httpServer);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const addr = httpServer.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => httpServer.close(resolve));
    mock.restoreAll();
  });

  beforeEach(async () => {
    usersStore.clear();
    connectionsStore.clear();
    recordsStore.clear();
    consentsStore.clear();
    auditLogsStore.clear();

    owner = await seedUser({ name: 'Alice', email: 'alice@example.com' });
    partner = await seedUser({ name: 'Bob', email: 'bob@example.com' });
    outsider = await seedUser({ name: 'Mallory', email: 'mallory@example.com' });
    seedPartnerConnection(owner.user.id, partner.user.id);
  });

  it('1-4. creates, retrieves, edits, and deletes a private record with encrypted sensitive fields', async () => {
    const sensitiveNote = 'Very private note that must be encrypted';
    const sensitiveLocation = 'Secret Cabin Room 404';

    const createRes = await request(app)
      .post('/api/v1/intimacy/records')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        recordDate: '2026-12-03T21:30:00.000Z',
        hasTime: true,
        locationType: 'custom',
        locationLabel: sensitiveLocation,
        roundsCount: 2,
        protectionMethods: ['condom'],
        productsUsed: ['water_based_lubricant'],
        customProducts: ['Silk Gel'],
        notes: sensitiveNote,
        experienceRating: 5,
        tags: ['evening'],
        visibility: 'private',
      })
      .expect(201);

    const recordId = createRes.body.data.id;
    assert.equal(createRes.body.data.notes, sensitiveNote);
    assert.equal(createRes.body.data.locationLabel, sensitiveLocation);

    // Verify stored MongoDB document does NOT contain plaintext note or locationLabel
    const stored = recordsStore.get(recordId);
    assert.ok(stored.notesEncrypted?.data);
    assert.ok(stored.notesEncrypted?.iv);
    assert.ok(stored.notesEncrypted?.tag);
    assert.ok(!JSON.stringify(stored).includes(sensitiveNote));
    assert.ok(!JSON.stringify(stored).includes(sensitiveLocation));

    // Retrieve
    const getRes = await request(app)
      .get(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    assert.equal(getRes.body.data.notes, sensitiveNote);

    // Edit
    const patchRes = await request(app)
      .patch(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ roundsCount: 3, notes: 'Updated private note' })
      .expect(200);
    assert.equal(patchRes.body.data.roundsCount, 3);
    assert.equal(patchRes.body.data.notes, 'Updated private note');

    // Delete
    await request(app)
      .delete(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    assert.equal(recordsStore.has(recordId), false);
  });

  it('5-7. filters by month/year, views privacy-safe calendar, and computes statistics separating missing vs no_protection', async () => {
    await request(app)
      .post('/api/v1/intimacy/records')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        recordDate: '2026-11-10T12:00:00.000Z',
        locationType: 'home',
        roundsCount: 1,
        protectionMethods: ['no_protection'],
        notes: 'Should never appear on calendar',
      })
      .expect(201);

    await request(app)
      .post('/api/v1/intimacy/records')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        recordDate: '2026-12-01T12:00:00.000Z',
        locationType: 'hotel',
        roundsCount: 2,
        protectionMethods: [], // empty -> not_recorded, NOT no_protection
      })
      .expect(201);

    // Filter November
    const novRes = await request(app)
      .get('/api/v1/intimacy/records?month=11&year=2026')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    assert.equal(novRes.body.data.length, 1);
    assert.equal(novRes.body.data[0].locationType, 'home');

    // Calendar for November (no sensitive notes/location exposed)
    const calRes = await request(app)
      .get('/api/v1/intimacy/calendar?month=11&year=2026')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    assert.equal(calRes.body.data.days.length, 1);
    assert.equal(calRes.body.data.days[0].date, '2026-11-10');
    assert.equal(calRes.body.data.days[0].count, 1);
    assert.equal(calRes.body.data.days[0].notes, undefined);

    // Statistics across all records
    const statsRes = await request(app)
      .get('/api/v1/intimacy/statistics?range=all')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200);
    assert.equal(statsRes.body.data.totalRecords, 2);
    const protMap = new Map(
      statsRes.body.data.protectionDistribution.map((p) => [p.method, p.count])
    );
    assert.equal(protMap.get('no_protection'), 1);
    assert.equal(protMap.get('not_recorded'), 1);
  });

  it('8-12. blocks partner from private records, enforces mutual consent for sharing, and revokes access immediately', async () => {
    const privateRes = await request(app)
      .post('/api/v1/intimacy/records')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        recordDate: '2026-12-02T20:00:00.000Z',
        partnerId: partner.user.id,
        notes: 'Private only',
        visibility: 'private',
      })
      .expect(201);

    const recordId = privateRes.body.data.id;

    // Partner cannot view private record
    await request(app)
      .get(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${partner.token}`)
      .expect(403);

    // Partner cannot see private record in list
    const partnerList1 = await request(app)
      .get('/api/v1/intimacy/records')
      .set('Authorization', `Bearer ${partner.token}`)
      .expect(200);
    assert.equal(partnerList1.body.data.length, 0);

    // Sharing fails before mutual consent
    await request(app)
      .patch(`/api/v1/intimacy/records/${recordId}/sharing`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: 'shared', partnerId: partner.user.id })
      .expect(403);

    // Owner enables consent (still only 1 side)
    await request(app)
      .patch('/api/v1/intimacy/privacy/consent')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ partnerId: partner.user.id, enabled: true })
      .expect(200);

    // Still fails until partner also enables consent
    await request(app)
      .patch(`/api/v1/intimacy/records/${recordId}/sharing`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: 'shared', partnerId: partner.user.id })
      .expect(403);

    // Partner enables consent
    await request(app)
      .patch('/api/v1/intimacy/privacy/consent')
      .set('Authorization', `Bearer ${partner.token}`)
      .send({ partnerId: owner.user.id, enabled: true })
      .expect(200);

    // Now owner can share
    await request(app)
      .patch(`/api/v1/intimacy/records/${recordId}/sharing`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: 'shared', partnerId: partner.user.id })
      .expect(200);

    // Authorized partner can view shared record, but cannot edit or delete
    const partnerRead = await request(app)
      .get(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${partner.token}`)
      .expect(200);
    assert.equal(partnerRead.body.data.id, recordId);
    assert.equal(partnerRead.body.data.isOwner, false);

    await request(app)
      .patch(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${partner.token}`)
      .send({ notes: 'Tampered' })
      .expect(403);

    await request(app)
      .delete(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${partner.token}`)
      .expect(403);

    // Revoke sharing on record
    await request(app)
      .patch(`/api/v1/intimacy/records/${recordId}/sharing`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ visibility: 'private' })
      .expect(200);

    // Partner access immediately removed
    await request(app)
      .get(`/api/v1/intimacy/records/${recordId}`)
      .set('Authorization', `Bearer ${partner.token}`)
      .expect(403);
  });

  it('13-14. rejects unauthorized Socket.IO channels, emits non-sensitive shared events, and keeps sensitive fields out of logs', async () => {
    const loggedLines = [];
    const logMock = mock.method(console, 'log', (...args) => loggedLines.push(args.join(' ')));
    const errMock = mock.method(console, 'error', (...args) => loggedLines.push(args.join(' ')));

    const outsiderSocket = createSocketClient(baseUrl, {
      auth: { token: outsider.token },
      transports: ['websocket'],
    });
    const partnerSocket = createSocketClient(baseUrl, {
      auth: { token: partner.token },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise((res) => outsiderSocket.on('connect', res)),
      new Promise((res) => partnerSocket.on('connect', res)),
    ]);

    try {
      // Outsider attempting to join intimacy room is rejected
      const outsiderJoinAck = await new Promise((resolve) => {
        outsiderSocket.emit('intimacy:join-room', { partnerId: owner.user.id }, resolve);
      });
      assert.equal(outsiderJoinAck.ok, false);

      // Enable mutual consent
      await request(app)
        .patch('/api/v1/intimacy/privacy/consent')
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ partnerId: partner.user.id, enabled: true })
        .expect(200);
      await request(app)
        .patch('/api/v1/intimacy/privacy/consent')
        .set('Authorization', `Bearer ${partner.token}`)
        .send({ partnerId: owner.user.id, enabled: true })
        .expect(200);

      const receivedEvents = [];
      partnerSocket.on('intimacy:record-created', (payload) => receivedEvents.push(payload));

      const secretNote = 'TOP_SECRET_NOTE_999';
      const secretLoc = 'TOP_SECRET_LOC_999';

      await request(app)
        .post('/api/v1/intimacy/records')
        .set('Authorization', `Bearer ${owner.token}`)
        .send({
          recordDate: '2026-12-04T10:00:00.000Z',
          partnerId: partner.user.id,
          locationType: 'custom',
          locationLabel: secretLoc,
          notes: secretNote,
          visibility: 'shared',
        })
        .expect(201);

      await new Promise((r) => setTimeout(r, 120));

      assert.equal(receivedEvents.length, 1);
      assert.equal(receivedEvents[0].visibility, 'shared');
      assert.ok(!JSON.stringify(receivedEvents[0]).includes(secretNote));
      assert.ok(!JSON.stringify(receivedEvents[0]).includes(secretLoc));

      // Verify audit logs and console logs contain zero sensitive data
      const allAudits = JSON.stringify(Array.from(auditLogsStore.values()));
      const allLogs = loggedLines.join('\n');
      assert.ok(!allAudits.includes(secretNote));
      assert.ok(!allAudits.includes(secretLoc));
      assert.ok(!allLogs.includes(secretNote));
      assert.ok(!allLogs.includes(secretLoc));
    } finally {
      outsiderSocket.disconnect();
      partnerSocket.disconnect();
      logMock.mock.restore();
      errMock.mock.restore();
    }
  });
});
