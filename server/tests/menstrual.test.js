import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, beforeEach, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.API_PREFIX = '/api/v1';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/spendwise_test';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_min_32_characters';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_min_32_characters';
process.env.BCRYPT_SALT_ROUNDS = '10';
process.env.MENSTRUAL_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

const [
  { default: app },
  { User },
  { MenstrualPeriod },
  { DailySymptom },
  { PartnerConnection },
  { computeCycleAnalytics },
  { signAccessToken },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/MenstrualPeriod.js'),
  import('../src/models/DailySymptom.js'),
  import('../src/models/PartnerConnection.js'),
  import('../src/services/menstrualCycle.service.js'),
  import('../src/utils/token.js'),
]);

const usersStore = new Map();
const periodsStore = new Map();
const symptomsStore = new Map();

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
    if ('$regex' in cond) {
      const re = new RegExp(cond.$regex);
      return re.test(String(itemVal || ''));
    }
    if ('$ne' in cond && String(itemVal) === String(cond.$ne)) return false;
    if ('$gte' in cond && !(normalizeComparable(itemVal) >= normalizeComparable(cond.$gte))) return false;
    if ('$lte' in cond && !(normalizeComparable(itemVal) <= normalizeComparable(cond.$lte))) return false;
    return true;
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
  const state = { sortSpec: null, limitVal: null };

  const resolve = () => {
    if (isSingle) return itemsOrItem;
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
    return list;
  };

  const query = {
    sort(spec) {
      state.sortSpec = spec;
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
  return {
    ...data,
    async save() {
      this.updatedAt = new Date();
      store.set(String(this._id), this);
      return this;
    },
  };
}

function installMocks() {
  mock.method(User, 'findOne', (filter = {}) => {
    const item = Array.from(usersStore.values()).find((u) => matchesFilter(u, filter)) || null;
    return makeChainQuery(item, true);
  });
  mock.method(User, 'findById', (id) => {
    const item = usersStore.get(String(id)) || null;
    return makeChainQuery(item, true);
  });
  mock.method(PartnerConnection, 'findOne', () => makeChainQuery(null, true));

  mock.method(MenstrualPeriod, 'create', async (payload) => {
    const now = new Date();
    const id = objectId();
    const doc = wrapDoc(periodsStore, {
      ...payload,
      _id: id,
      id,
      createdAt: now,
      updatedAt: now,
    });
    periodsStore.set(id, doc);
    return doc;
  });
  mock.method(MenstrualPeriod, 'find', (filter = {}) => {
    const list = Array.from(periodsStore.values()).filter((p) => matchesFilter(p, filter));
    return makeChainQuery(list, false);
  });
  mock.method(MenstrualPeriod, 'findOne', (filter = {}) => {
    const item = Array.from(periodsStore.values()).find((p) => matchesFilter(p, filter)) || null;
    return makeChainQuery(item, true);
  });
  mock.method(MenstrualPeriod, 'findOneAndDelete', async (filter = {}) => {
    const item = Array.from(periodsStore.values()).find((p) => matchesFilter(p, filter)) || null;
    if (!item) return null;
    periodsStore.delete(String(item._id));
    return item;
  });

  mock.method(DailySymptom, 'create', async (payload) => {
    const now = new Date();
    const id = objectId();
    const doc = wrapDoc(symptomsStore, {
      ...payload,
      _id: id,
      id,
      createdAt: now,
      updatedAt: now,
    });
    symptomsStore.set(id, doc);
    return doc;
  });
  mock.method(DailySymptom, 'find', (filter = {}) => {
    const list = Array.from(symptomsStore.values()).filter((s) => matchesFilter(s, filter));
    return makeChainQuery(list, false);
  });
  mock.method(DailySymptom, 'findOne', (filter = {}) => {
    const item = Array.from(symptomsStore.values()).find((s) => matchesFilter(s, filter)) || null;
    return makeChainQuery(item, true);
  });
  mock.method(DailySymptom, 'findOneAndDelete', async (filter = {}) => {
    const item = Array.from(symptomsStore.values()).find((s) => matchesFilter(s, filter)) || null;
    if (!item) return null;
    symptomsStore.delete(String(item._id));
    return item;
  });
}

function seedUser(name, email) {
  const id = objectId();
  const user = {
    _id: id,
    id,
    name,
    email,
    isActive: true,
    tokenVersion: 0,
    timezone: 'Asia/Kolkata',
    toJSON() {
      return {
        id: this.id,
        name: this.name,
        email: this.email,
        timezone: this.timezone,
      };
    },
  };
  usersStore.set(id, user);
  const token = signAccessToken(user);
  return { user, token };
}

describe('Menstrual Cycle Tracker — Calculations, API & Privacy', () => {
  beforeEach(() => {
    mock.restoreAll();
    usersStore.clear();
    periodsStore.clear();
    symptomsStore.clear();
    installMocks();
  });

  after(() => {
    mock.restoreAll();
  });

  it('computes cycle lengths, averages, and dynamic ovulation without assuming 28-day cycle', () => {
    const periods = [
      { _id: '1', startDateKey: '2026-08-01', endDateKey: '2026-08-05' }, // 5 days
      { _id: '2', startDateKey: '2026-08-31', endDateKey: '2026-09-04' }, // cycle=30, dur=5
      { _id: '3', startDateKey: '2026-10-02', endDateKey: '2026-10-07' }, // cycle=32, dur=6
      { _id: '4', startDateKey: '2026-11-02', endDateKey: null },         // cycle=31, ongoing
    ];

    const analytics = computeCycleAnalytics(periods, '2026-11-03');
    assert.equal(analytics.completedCyclesCount, 3);
    assert.equal(analytics.averageCycleLength, 31);
    assert.equal(analytics.averagePeriodDuration, 5); // ongoing period excluded -> avg(5,5,6)=5.33 -> 5
    assert.equal(analytics.shortestCycle, 30);
    assert.equal(analytics.longestCycle, 32);
    assert.equal(analytics.cycleVariationDays, 2);
    assert.equal(analytics.regularityStatus, 'very_regular');
    assert.equal(analytics.hasSufficientPredictionData, true);
    assert.equal(analytics.currentCycleDay, 2);
    assert.equal(analytics.currentPhase.key, 'menstrual');
    assert.equal(analytics.predictedNextPeriodDate, '2026-12-03');
    // Dynamic ovulation: 31 - 14 = 17 days after 2026-11-02 => 2026-11-19 (NOT hardcoded day 14)
    assert.equal(analytics.estimatedOvulationDate, '2026-11-19');
    assert.deepEqual(analytics.estimatedFertileWindow, {
      startDate: '2026-11-14',
      endDate: '2026-11-20',
    });
    assert.deepEqual(analytics.estimatedSafeWindows, {
      preOvulation: { startDate: '2026-11-07', endDate: '2026-11-13' },
      postOvulation: { startDate: '2026-11-21', endDate: '2026-12-02' },
    });
    assert.equal(analytics.isTodayEstimatedSafeDay, false);

    const closedPeriods = [
      ...periods.slice(0, 3),
      { _id: '4', startDateKey: '2026-11-02', endDateKey: '2026-11-06' },
    ];
    assert.equal(computeCycleAnalytics(closedPeriods, '2026-11-25').isTodayEstimatedSafeDay, true);
    assert.equal(computeCycleAnalytics(closedPeriods, '2026-11-16').isTodayEstimatedSafeDay, false);
  });

  it('withholds predictions when fewer than 2 completed cycles are logged', () => {
    const periods = [
      { _id: '1', startDateKey: '2026-10-01', endDateKey: '2026-10-05' },
      { _id: '2', startDateKey: '2026-10-30', endDateKey: '2026-11-03' },
    ];
    const analytics = computeCycleAnalytics(periods, '2026-11-12');
    assert.equal(analytics.completedCyclesCount, 1);
    assert.equal(analytics.hasSufficientPredictionData, false);
    assert.equal(analytics.predictedNextPeriodDate, null);
    assert.equal(analytics.estimatedOvulationDate, null);
    assert.equal(analytics.estimatedFertileWindow, null);
    assert.equal(analytics.currentPhase.key, 'tracking');
  });

  it('supports period CRUD, ongoing period closure, overlap prevention, and encrypted notes', async () => {
    const { token } = seedUser('Ananya', 'ananya@example.com');

    // Create 3 historical periods + ongoing period
    const r1 = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${token}`)
      .send({ startDate: '2026-08-01', endDate: '2026-08-05', flow: 'medium', notes: 'Private note 1' });
    assert.equal(r1.status, 201);
    assert.equal(r1.body.data.durationDays, 5);
    assert.equal(r1.body.data.notes, 'Private note 1');

    // Verify stored record has encrypted notes (never plaintext in DB)
    const rawDoc = periodsStore.get(r1.body.data.id);
    assert.ok(rawDoc.notesEncrypted?.data);
    assert.equal(rawDoc.notes, undefined);

    // Reject overlapping period
    const overlapRes = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${token}`)
      .send({ startDate: '2026-08-04', endDate: '2026-08-08' });
    assert.equal(overlapRes.status, 409);

    // Reject invalid range (endDate < startDate)
    const invalidRange = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${token}`)
      .send({ startDate: '2026-09-05', endDate: '2026-09-02' });
    assert.equal(invalidRange.status, 422);

    // Create ongoing period
    const ongoingRes = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${token}`)
      .send({ startDate: '2026-10-01', endDate: null, flow: 'heavy' });
    assert.equal(ongoingRes.status, 201);
    assert.equal(ongoingRes.body.data.isOngoing, true);
    assert.equal(ongoingRes.body.data.durationDays, null);

    // Cannot create second ongoing period while one is active
    const secondOngoing = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${token}`)
      .send({ startDate: '2026-11-01', endDate: null });
    assert.equal(secondOngoing.status, 409);

    // End the ongoing period
    const endedRes = await request(app)
      .patch(`/api/v1/menstrual-tracker/periods/${ongoingRes.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ endDate: '2026-10-05' });
    assert.equal(endedRes.status, 200);
    assert.equal(endedRes.body.data.isOngoing, false);
    assert.equal(endedRes.body.data.durationDays, 5);

    // Allow logging an earlier start-date-only historical period before a completed period
    const historicalStartOnly = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${token}`)
      .send({ startDate: '2026-09-01', endDate: null });
    assert.equal(historicalStartOnly.status, 201);

    // Reject start-date-only entry whose startDate falls inside an existing completed range
    const insideExisting = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${token}`)
      .send({ startDate: '2026-10-03', endDate: null });
    assert.equal(insideExisting.status, 409);

    // Delete period
    const delRes = await request(app)
      .delete(`/api/v1/menstrual-tracker/periods/${r1.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delRes.status, 200);
  });

  it('prevents duplicate daily symptom entries and hides private notes on calendar', async () => {
    const { token } = seedUser('Ananya', 'ananya@example.com');

    const createSym = await request(app)
      .post('/api/v1/menstrual-tracker/symptoms')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-10-02',
        symptoms: ['cramps', 'fatigue'],
        mood: ['calm'],
        flow: 'medium',
        painLevel: 6,
        energyLevel: 3,
        sleepQuality: 4,
        notes: 'Top secret symptom note',
      });
    assert.equal(createSym.status, 201);

    // Posting same date updates existing entry instead of creating duplicate
    const updateSym = await request(app)
      .post('/api/v1/menstrual-tracker/symptoms')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-10-02',
        symptoms: ['cramps', 'headache'],
        mood: ['irritable'],
        flow: 'heavy',
        painLevel: 7,
        energyLevel: 2,
        sleepQuality: 3,
        notes: 'Updated secret note',
      });
    assert.equal(updateSym.status, 200);
    assert.equal(symptomsStore.size, 1);
    assert.deepEqual(updateSym.body.data.symptoms, ['cramps', 'headache']);

    // Calendar never exposes private notes directly
    const calRes = await request(app)
      .get('/api/v1/menstrual-tracker/calendar?month=10&year=2026')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(calRes.status, 200);
    const oct2 = calRes.body.data.days.find((d) => d.date === '2026-10-02');
    assert.equal(oct2.hasSymptoms, true);
    assert.equal(oct2.notes, undefined);
    assert.equal(JSON.stringify(calRes.body.data).includes('Updated secret note'), false);

    // Insights aggregates symptoms & moods
    const insightsRes = await request(app)
      .get('/api/v1/menstrual-tracker/insights')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(insightsRes.status, 200);
    assert.equal(insightsRes.body.data.charts.symptomFrequency.length, 2);
    assert.equal(insightsRes.body.data.charts.moodDistribution[0].mood, 'irritable');
  });

  it('enforces strict user ownership, authentication, and payload security', async () => {
    const userA = seedUser('User A', 'a@example.com');
    const userB = seedUser('User B', 'b@example.com');

    // Unauthenticated request rejected
    const unauth = await request(app).get('/api/v1/menstrual-tracker/dashboard');
    assert.equal(unauth.status, 401);

    // Reject client-supplied userId in payload
    const spoofed = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ startDate: '2026-10-01', userId: userB.user.id });
    assert.equal(spoofed.status, 422);

    // User A creates a period & symptom
    const pA = await request(app)
      .post('/api/v1/menstrual-tracker/periods')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ startDate: '2026-10-01', endDate: '2026-10-05', notes: 'User A secret' });
    assert.equal(pA.status, 201);

    const sA = await request(app)
      .post('/api/v1/menstrual-tracker/symptoms')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ date: '2026-10-02', symptoms: ['cramps'], notes: 'User A symptom' });
    assert.equal(sA.status, 201);

    // User B cannot access, modify, or delete User A's records
    const getB = await request(app)
      .get(`/api/v1/menstrual-tracker/periods/${pA.body.data.id}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(getB.status, 404);

    const patchB = await request(app)
      .patch(`/api/v1/menstrual-tracker/periods/${pA.body.data.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ notes: 'Hacked' });
    assert.equal(patchB.status, 404);

    const delB = await request(app)
      .delete(`/api/v1/menstrual-tracker/periods/${pA.body.data.id}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(delB.status, 404);

    const patchSymB = await request(app)
      .patch(`/api/v1/menstrual-tracker/symptoms/${sA.body.data.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ notes: 'Hacked' });
    assert.equal(patchSymB.status, 404);

    const delSymB = await request(app)
      .delete(`/api/v1/menstrual-tracker/symptoms/${sA.body.data.id}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(delSymB.status, 404);

    // User B dashboard shows zero records
    const dashB = await request(app)
      .get('/api/v1/menstrual-tracker/dashboard')
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(dashB.status, 200);
    assert.equal(dashB.body.data.hasData, false);
    assert.equal(dashB.body.data.recentActivity.periods.length, 0);
  });
});
