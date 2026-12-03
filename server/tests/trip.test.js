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
  { Category },
  { Trip },
  { TripActivity },
  { Expense },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/Category.js'),
  import('../src/models/Trip.js'),
  import('../src/models/TripActivity.js'),
  import('../src/models/Expense.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const categoriesStore = new Map();
const tripsStore = new Map();
const activitiesStore = new Map();
const expensesStore = new Map();

const objectId = () => crypto.randomBytes(12).toString('hex');

function evaluateCondition(itemVal, cond) {
  if (cond instanceof RegExp) return cond.test(String(itemVal ?? ''));
  if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
    if ('$in' in cond) return cond.$in.some((v) => String(v) === String(itemVal));
    if ('$elemMatch' in cond && Array.isArray(itemVal)) {
      return itemVal.some((el) => matchesFilter(el, cond.$elemMatch));
    }
  }
  if (cond === null) return itemVal === null || itemVal === undefined;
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
  const state = { sortSpec: null, skipVal: 0, limitVal: null, populates: [] };

  const applyPopulate = (doc) => {
    if (!doc) return null;
    const cloned = { ...doc, save: doc.save, toJSON: doc.toJSON };
    for (const pop of state.populates) {
      if (pop === 'categoryId' && cloned.categoryId) {
        const cat = categoriesStore.get(String(cloned.categoryId));
        if (cat) cloned.categoryId = { ...cat.toJSON() };
      }
      if (pop === 'createdBy' && cloned.createdBy) {
        const u = usersStore.get(String(cloned.createdBy));
        if (u) cloned.createdBy = { id: u._id, name: u.name, email: u.email };
      }
      if (pop === 'expenseId' && cloned.expenseId) {
        const exp = expensesStore.get(String(cloned.expenseId));
        if (exp) cloned.expenseId = { ...exp.toJSON() };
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
    if (state.skipVal) list = list.slice(state.skipVal);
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
    skip(n) {
      state.skipVal = n;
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

async function registerTestUser(name, email) {
  const res = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    password: 'Password123',
    timezone: 'Asia/Kolkata',
  });
  return res.body.data;
}

describe('SpendWise Travel History & Activity Tracking API (/api/v1/trips)', () => {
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

    mock.method(Category, 'find', (filter) => {
      const list = [...categoriesStore.values()].filter((c) => matchesFilter(c, filter));
      return makeChainQuery(list, false);
    });
    mock.method(Category, 'findOne', (filter) => {
      const found = [...categoriesStore.values()].find((c) => matchesFilter(c, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Category, 'insertMany', async (docs) => {
      return docs.map((d) => {
        const rec = {
          _id: objectId(),
          ...d,
          userId: String(d.userId),
          toJSON() {
            return { ...this, id: this._id };
          },
        };
        categoriesStore.set(rec._id, rec);
        return rec;
      });
    });

    mock.method(Trip, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        ownerId: String(data.ownerId),
        isDeleted: false,
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          tripsStore.set(this._id, this);
          return this;
        },
      };
      tripsStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Trip, 'findOne', (filter) => {
      const found = [...tripsStore.values()].find((t) => matchesFilter(t, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Trip, 'find', (filter) => {
      const list = [...tripsStore.values()].filter((t) => matchesFilter(t, filter));
      return makeChainQuery(list, false);
    });
    mock.method(Trip, 'countDocuments', async (filter) => {
      return [...tripsStore.values()].filter((t) => matchesFilter(t, filter)).length;
    });

    mock.method(TripActivity, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        tripId: String(data.tripId),
        createdBy: String(data.createdBy),
        expenseId: data.expenseId ? String(data.expenseId) : null,
        isDeleted: false,
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          activitiesStore.set(this._id, this);
          return this;
        },
      };
      activitiesStore.set(rec._id, rec);
      return rec;
    });
    mock.method(TripActivity, 'findOne', (filter) => {
      const found = [...activitiesStore.values()].find((a) => matchesFilter(a, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(TripActivity, 'find', (filter) => {
      const list = [...activitiesStore.values()].filter((a) => matchesFilter(a, filter));
      return makeChainQuery(list, false);
    });
    mock.method(TripActivity, 'countDocuments', async (filter) => {
      return [...activitiesStore.values()].filter((a) => matchesFilter(a, filter)).length;
    });
    mock.method(TripActivity, 'updateMany', async (filter, update) => {
      let modifiedCount = 0;
      for (const act of activitiesStore.values()) {
        if (matchesFilter(act, filter)) {
          Object.assign(act, update.$set);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });

    mock.method(Expense, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        categoryId: String(data.categoryId),
        createdBy: String(data.createdBy),
        tripId: data.tripId ? String(data.tripId) : null,
        sharedTripId: data.sharedTripId ? String(data.sharedTripId) : null,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          expensesStore.set(this._id, this);
          return this;
        },
      };
      expensesStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Expense, 'findById', (id) => makeChainQuery(expensesStore.get(String(id)) || null, true));
    mock.method(Expense, 'findOne', (filter) => {
      const found = [...expensesStore.values()].find((e) => matchesFilter(e, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Expense, 'find', (filter) => {
      const list = [...expensesStore.values()].filter((e) => matchesFilter(e, filter));
      return makeChainQuery(list, false);
    });
    mock.method(Expense, 'countDocuments', async (filter) => {
      return [...expensesStore.values()].filter((e) => matchesFilter(e, filter)).length;
    });
    mock.method(Expense, 'updateMany', async (filter, update) => {
      let modifiedCount = 0;
      for (const exp of expensesStore.values()) {
        if (matchesFilter(exp, filter)) {
          Object.assign(exp, update.$set);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });
    mock.method(Expense, 'aggregate', async (pipeline) => {
      const matchStage = pipeline.find((s) => s.$match)?.$match || {};
      const matched = [...expensesStore.values()].filter((e) => matchesFilter(e, matchStage));
      const totalAmountPaise = matched.reduce((sum, e) => sum + (e.amountPaise || 0), 0);
      return matched.length > 0 ? [{ _id: null, totalAmountPaise }] : [];
    });
  });

  after(() => {
    mock.restoreAll();
  });

  beforeEach(() => {
    usersStore.clear();
    tokensStore.clear();
    categoriesStore.clear();
    tripsStore.clear();
    activitiesStore.clear();
    expensesStore.clear();
  });

  it('creates trips with odometer auto-distance, records activities, and computes travel history stats', async () => {
    const { accessToken } = await registerTestUser('Aarav', 'aarav@example.com');
    const cats = (
      await request(app)
        .get('/api/v1/categories?type=expense')
        .set('Authorization', `Bearer ${accessToken}`)
    ).body.data;
    const fuelCat = cats.find((c) => c.slug === 'petrol-fuel');
    const foodCat = cats.find((c) => c.slug === 'food-dining');

    // Invalid odometer rejected
    const badOdo = await request(app)
      .post('/api/v1/trips')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Bad Odo',
        startLocation: 'Bengaluru',
        destination: 'Mysuru',
        startDate: '2026-12-01T00:00:00.000Z',
        endDate: '2026-12-02T00:00:00.000Z',
        startOdometer: 5000,
        endOdometer: 4900,
      });
    assert.equal(badOdo.status, 422);

    // Valid trip with auto-computed distance (12500 - 12220 = 280 km)
    const tripRes = await request(app)
      .post('/api/v1/trips')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Coorg Weekend Drive',
        startLocation: 'Bengaluru',
        destination: 'Coorg',
        startDate: '2026-12-01T00:00:00.000Z',
        endDate: '2026-12-03T00:00:00.000Z',
        purpose: 'leisure',
        transportType: 'car',
        status: 'completed',
        startOdometer: 12220,
        endOdometer: 12500,
        description: 'Coffee estates & waterfalls',
        photos: ['https://example.com/coorg.jpg'],
      });
    assert.equal(tripRes.status, 201);
    const trip = tripRes.body.data;
    assert.equal(trip.totalDistanceKm, 280);

    // Create expense inside trip + link existing expense
    const fuelExpRes = await request(app)
      .post(`/api/v1/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Shell Petrol',
        amountPaise: 250000,
        categoryId: fuelCat.id,
        paymentMethod: 'upi',
        expenseDate: '2026-12-01T06:30:00.000Z',
      });
    assert.equal(fuelExpRes.status, 201);

    const existingFoodExp = (
      await request(app)
        .post('/api/v1/expenses')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Coorg Lunch',
          amountPaise: 120000,
          categoryId: foodCat.id,
          paymentMethod: 'cash',
          expenseDate: '2026-12-02T07:00:00.000Z',
        })
    ).body.data;

    const linkRes = await request(app)
      .post(`/api/v1/trips/${trip.id}/expenses/link`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ expenseId: existingFoodExp.id });
    assert.equal(linkRes.status, 200);

    // Record trip activities
    const act1 = await request(app)
      .post(`/api/v1/trips/${trip.id}/activities`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        activityType: 'petrol_stop',
        name: 'Shell Refuel',
        location: 'Mysuru Road',
        activityAt: '2026-12-01T06:30:00.000Z',
        expenseId: fuelExpRes.body.data.id,
      });
    assert.equal(act1.status, 201);

    const act2 = await request(app)
      .post(`/api/v1/trips/${trip.id}/activities`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        activityType: 'visited_place',
        name: 'Abbey Falls',
        location: 'Madikeri',
        activityAt: '2026-12-02T05:00:00.000Z',
        photoUrl: 'https://example.com/abbey.jpg',
      });
    assert.equal(act2.status, 201);

    // Trip expenses & category breakdown
    const breakdownRes = await request(app)
      .get(`/api/v1/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(breakdownRes.status, 200);
    assert.equal(breakdownRes.body.data.totalAmountPaise, 370000);
    assert.equal(breakdownRes.body.data.breakdown.length, 2);

    // Travel history stats
    const historyRes = await request(app)
      .get('/api/v1/trips/history')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.totalTrips, 1);
    assert.equal(historyRes.body.data.totalDistanceKm, 280);
    assert.equal(historyRes.body.data.totalTravelSpendingPaise, 370000);
    assert.equal(historyRes.body.data.topDestinations[0].destination, 'Coorg');
    assert.equal(historyRes.body.data.monthlyStats.length, 1);
  });

  it('enforces ownership authorization and preserves original expenses when deleting a trip', async () => {
    const owner = await registerTestUser('Owner', 'owner@example.com');
    const outsider = await registerTestUser('Outsider', 'outsider@example.com');

    const cats = (
      await request(app)
        .get('/api/v1/categories?type=expense')
        .set('Authorization', `Bearer ${owner.accessToken}`)
    ).body.data;
    const travelCat = cats.find((c) => c.slug === 'travel');

    const tripId = (
      await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send({
          title: 'Goa Trip',
          startLocation: 'Pune',
          destination: 'Goa',
          startDate: '2026-12-10T00:00:00.000Z',
          endDate: '2026-12-12T00:00:00.000Z',
        })
    ).body.data.id;

    // Outsider blocked from viewing, editing, adding activities, or deleting
    const outGet = await request(app)
      .get(`/api/v1/trips/${tripId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    assert.equal(outGet.status, 403);

    const outDel = await request(app)
      .delete(`/api/v1/trips/${tripId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    assert.equal(outDel.status, 403);

    // Owner creates an expense inside the trip
    const expRes = await request(app)
      .post(`/api/v1/trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        title: 'Train Ticket',
        amountPaise: 150000,
        categoryId: travelCat.id,
        paymentMethod: 'upi',
      });
    assert.equal(expRes.status, 201);
    const expenseId = expRes.body.data.id;

    // Delete the trip
    const delTripRes = await request(app)
      .delete(`/api/v1/trips/${tripId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`);
    assert.equal(delTripRes.status, 200);

    // Original financial Expense MUST still exist and remain active in user's ledger!
    const preservedExp = await request(app)
      .get(`/api/v1/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`);
    assert.equal(preservedExp.status, 200);
    assert.equal(preservedExp.body.data.amountPaise, 150000);
    assert.equal(preservedExp.body.data.tripId, null);
  });
});
