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
  { Expense },
  { Income },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/Category.js'),
  import('../src/models/Trip.js'),
  import('../src/models/Expense.js'),
  import('../src/models/Income.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const categoriesStore = new Map();
const expensesStore = new Map();

const objectId = () => crypto.randomBytes(12).toString('hex');

function evaluateCondition(itemVal, cond) {
  if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
    if ('$ne' in cond) return String(itemVal) !== String(cond.$ne);
    if ('$in' in cond) return cond.$in.some((v) => String(v) === String(itemVal));
    if ('$gte' in cond || '$lte' in cond) {
      const num = itemVal instanceof Date ? itemVal.getTime() : Number(itemVal);
      if ('$gte' in cond && num < (cond.$gte instanceof Date ? cond.$gte.getTime() : Number(cond.$gte))) {
        return false;
      }
      if ('$lte' in cond && num > (cond.$lte instanceof Date ? cond.$lte.getTime() : Number(cond.$lte))) {
        return false;
      }
      return true;
    }
  }
  if (cond === null) return itemVal === null || itemVal === undefined;
  return String(itemVal) === String(cond);
}

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, cond]) => {
    if (cond === undefined) return true;
    if (key === '$or') return cond.some((sub) => matchesFilter(item, sub));
    return evaluateCondition(item[key], cond);
  });
}

function makeChainQuery(itemsOrItem, isSingle = false) {
  const state = { sortSpec: null, populates: [] };

  const resolve = () => {
    if (isSingle) {
      if (!itemsOrItem) return null;
      const cloned = { ...itemsOrItem, save: itemsOrItem.save, toJSON: itemsOrItem.toJSON };
      for (const pop of state.populates) {
        if (pop === 'categoryId' && cloned.categoryId) {
          const cat = categoriesStore.get(String(cloned.categoryId));
          if (cat) cloned.categoryId = { ...cat.toJSON() };
        }
        if (pop === 'createdBy' && cloned.createdBy) {
          const u = usersStore.get(String(cloned.createdBy));
          if (u) cloned.createdBy = { id: u._id, name: u.name, email: u.email };
        }
      }
      return cloned;
    }

    const list = [...itemsOrItem];
    if (state.sortSpec) {
      const entries = Object.entries(state.sortSpec);
      list.sort((a, b) => {
        for (const [field, dir] of entries) {
          if (a[field] < b[field]) return -1 * dir;
          if (a[field] > b[field]) return 1 * dir;
        }
        return 0;
      });
    }
    return list;
  };

  return {
    select() {
      return this;
    },
    sort(spec) {
      state.sortSpec = spec;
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

function makeUserRecord(doc) {
  return {
    _id: doc._id || objectId(),
    name: doc.name,
    email: doc.email.toLowerCase(),
    passwordHash: doc.passwordHash,
    defaultCurrency: 'INR',
    timezone: doc.timezone || 'Asia/Kolkata',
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
}

function makeCategoryRecord(doc) {
  return {
    _id: doc._id || objectId(),
    userId: String(doc.userId),
    name: doc.name,
    slug: doc.slug,
    type: doc.type || 'expense',
    icon: doc.icon || 'tag',
    color: doc.color || '#6366F1',
    isDefault: Boolean(doc.isDefault),
    isArchived: Boolean(doc.isArchived),
    toJSON() {
      return {
        id: this._id,
        userId: this.userId,
        name: this.name,
        slug: this.slug,
        type: this.type,
        icon: this.icon,
        color: this.color,
        isDefault: this.isDefault,
        isArchived: this.isArchived,
      };
    },
    async save() {
      categoriesStore.set(this._id, this);
      return this;
    },
  };
}

function makeExpenseRecord(doc) {
  return {
    _id: doc._id || objectId(),
    title: doc.title,
    amountPaise: doc.amountPaise,
    categoryId: String(doc.categoryId),
    description: doc.description || '',
    expenseDate: doc.expenseDate ? new Date(doc.expenseDate) : new Date(),
    paymentMethod: doc.paymentMethod,
    notes: doc.notes || '',
    tripId: null,
    sharedTripId: null,
    createdBy: String(doc.createdBy),
    isDeleted: Boolean(doc.isDeleted),
    createdAt: new Date(),
    updatedAt: new Date(),
    toJSON() {
      return {
        id: this._id,
        title: this.title,
        amountPaise: this.amountPaise,
        categoryId: this.categoryId,
        description: this.description,
        expenseDate: this.expenseDate,
        paymentMethod: this.paymentMethod,
        notes: this.notes,
        tripId: this.tripId,
        sharedTripId: this.sharedTripId,
        createdBy: this.createdBy,
        isDeleted: this.isDeleted,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt,
      };
    },
    async save() {
      expensesStore.set(this._id, this);
      return this;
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

describe('SpendWise Categories Management API (/api/v1/categories)', () => {
  before(() => {
    mock.method(User, 'findOne', (filter) => {
      const found = [...usersStore.values()].find((u) => matchesFilter(u, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(User, 'findById', (id) => makeChainQuery(usersStore.get(String(id)) || null, true));
    mock.method(User, 'create', async (data) => {
      const rec = makeUserRecord(data);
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
        const rec = makeCategoryRecord(d);
        categoriesStore.set(rec._id, rec);
        return rec;
      });
    });
    mock.method(Category, 'create', async (data) => {
      const rec = makeCategoryRecord(data);
      categoriesStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Category, 'deleteOne', async (filter) => {
      for (const [id, cat] of categoriesStore.entries()) {
        if (matchesFilter(cat, filter)) {
          categoriesStore.delete(id);
          return { deletedCount: 1 };
        }
      }
      return { deletedCount: 0 };
    });

    mock.method(Trip, 'find', () => makeChainQuery([], false));

    mock.method(Expense, 'create', async (data) => {
      const rec = makeExpenseRecord(data);
      expensesStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Expense, 'findById', (id) => {
      return makeChainQuery(expensesStore.get(String(id)) || null, true);
    });
    mock.method(Expense, 'findOne', (filter) => {
      const found = [...expensesStore.values()].find((e) => matchesFilter(e, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Expense, 'countDocuments', async (filter) => {
      return [...expensesStore.values()].filter((e) => matchesFilter(e, filter)).length;
    });
    mock.method(Expense, 'updateMany', async (filter, update) => {
      let modifiedCount = 0;
      for (const exp of expensesStore.values()) {
        if (matchesFilter(exp, filter)) {
          if (update?.$set?.categoryId) {
            exp.categoryId = String(update.$set.categoryId);
          }
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });
    mock.method(Expense, 'aggregate', async (pipeline) => {
      const matchStage = pipeline.find((s) => s.$match)?.$match || {};
      const matched = [...expensesStore.values()].filter((e) => matchesFilter(e, matchStage));
      const grouped = new Map();
      for (const exp of matched) {
        const key = String(exp.categoryId);
        const cur = grouped.get(key) || { _id: key, totalAmountPaise: 0, expenseCount: 0 };
        cur.totalAmountPaise += exp.amountPaise;
        cur.expenseCount += 1;
        grouped.set(key, cur);
      }
      return [...grouped.values()];
    });

    mock.method(Income, 'countDocuments', async () => 0);
    mock.method(Income, 'updateMany', async () => ({ modifiedCount: 0 }));
    mock.method(Income, 'aggregate', async () => []);
  });

  after(() => {
    mock.restoreAll();
  });

  beforeEach(() => {
    usersStore.clear();
    tokensStore.clear();
    categoriesStore.clear();
    expensesStore.clear();
  });

  it('seeds all 13 default expense categories and 5 default income categories per user', async () => {
    const { accessToken } = await registerTestUser('Aarav', 'aarav@example.com');

    const expCats = await request(app)
      .get('/api/v1/categories?type=expense')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(expCats.status, 200);
    assert.equal(expCats.body.data.length, 13);

    const incCats = await request(app)
      .get('/api/v1/categories?type=income')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(incCats.status, 200);
    assert.equal(incCats.body.data.length, 5);

    const names = new Set([
      ...expCats.body.data.map((c) => c.name),
      ...incCats.body.data.map((c) => c.name),
    ]);
    assert.ok(names.has('Petrol & Fuel'));
    assert.ok(names.has('Vehicle Maintenance'));
    assert.ok(names.has('Freelancing'));
    assert.ok(names.has('Investment Income'));
  });

  it('creates and edits custom categories, protects defaults, and isolates users', async () => {
    const userA = await registerTestUser('User A', 'usera@example.com');
    const userB = await registerTestUser('User B', 'userb@example.com');

    // Invalid icon rejected
    const badIcon = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ name: 'Pets', type: 'expense', icon: 'not-an-icon', color: '#F97316' });
    assert.equal(badIcon.status, 422);

    // Create custom category
    const createRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ name: 'Coffee & Cafe', type: 'expense', icon: 'coffee', color: '#EA580C' });
    assert.equal(createRes.status, 201);
    const customCat = createRes.body.data;
    assert.equal(customCat.isDefault, false);

    // Edit custom category
    const editRes = await request(app)
      .patch(`/api/v1/categories/${customCat.id}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ name: 'Specialty Coffee', color: '#D946EF' });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.data.name, 'Specialty Coffee');
    assert.equal(editRes.body.data.color, '#D946EF');

    // User B cannot edit or delete User A's custom category
    const crossEdit = await request(app)
      .patch(`/api/v1/categories/${customCat.id}`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ name: 'Hijacked' });
    assert.equal(crossEdit.status, 404);

    // Default category cannot be edited or deleted
    const defaults = (
      await request(app)
        .get('/api/v1/categories?type=expense')
        .set('Authorization', `Bearer ${userA.accessToken}`)
    ).body.data;
    const defaultCat = defaults.find((c) => c.isDefault);

    const editDefault = await request(app)
      .patch(`/api/v1/categories/${defaultCat.id}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ name: 'Renamed Default' });
    assert.equal(editDefault.status, 400);

    const delDefault = await request(app)
      .delete(`/api/v1/categories/${defaultCat.id}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(delDefault.status, 400);
  });

  it('prevents deleting referenced categories without reassignment and reassigns safely', async () => {
    const { accessToken } = await registerTestUser('Meera', 'meera@example.com');

    const customCat = (
      await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Gym & Sports', type: 'expense', icon: 'dumbbell', color: '#22C55E' })
    ).body.data;

    const allCats = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${accessToken}`)
    ).body.data;
    const otherExpenseCat = allCats.find((c) => c.slug === 'other');
    const incomeCat = allCats.find((c) => c.type === 'income');

    const expRes = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Monthly Gym Fee',
        amountPaise: 250000,
        categoryId: customCat.id,
        paymentMethod: 'upi',
      });
    assert.equal(expRes.status, 201);
    const expenseId = expRes.body.data.id;

    // Blind delete without reassignment -> 409 Conflict
    const blindDelete = await request(app)
      .delete(`/api/v1/categories/${customCat.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(blindDelete.status, 409);
    assert.equal(blindDelete.body.error.details.referencedCount, 1);

    // Incompatible replacement type -> 400 Bad Request
    const badReassign = await request(app)
      .delete(`/api/v1/categories/${customCat.id}?reassignToCategoryId=${incomeCat.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(badReassign.status, 400);

    // Safe delete with valid replacement category
    const safeDelete = await request(app)
      .delete(`/api/v1/categories/${customCat.id}?reassignToCategoryId=${otherExpenseCat.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(safeDelete.status, 200);
    assert.equal(safeDelete.body.data.reassignedCount, 1);

    // Verify expense is now reassigned to otherExpenseCat
    const updatedExpense = await request(app)
      .get(`/api/v1/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(updatedExpense.status, 200);
    assert.equal(updatedExpense.body.data.categoryId, otherExpenseCat.id);
  });

  it('calculates category-wise spending summary accurately in integer paise', async () => {
    const { accessToken } = await registerTestUser('Kabir', 'kabir@example.com');
    const expCats = (
      await request(app)
        .get('/api/v1/categories?type=expense')
        .set('Authorization', `Bearer ${accessToken}`)
    ).body.data;

    const food = expCats.find((c) => c.slug === 'food-dining');
    const fuel = expCats.find((c) => c.slug === 'petrol-fuel');

    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Dinner',
        amountPaise: 75000,
        categoryId: food.id,
        paymentMethod: 'upi',
        expenseDate: '2026-12-03T10:00:00.000Z',
      });

    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Petrol Refill',
        amountPaise: 25000,
        categoryId: fuel.id,
        paymentMethod: 'credit_card',
        expenseDate: '2026-12-03T11:00:00.000Z',
      });

    const statsRes = await request(app)
      .get('/api/v1/categories/spending?type=expense')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.grandTotalPaise, 100000);
    assert.equal(statsRes.body.data.totalExpenseCount, 2);

    const topCategory = statsRes.body.data.categories[0];
    assert.equal(topCategory.slug, 'food-dining');
    assert.equal(topCategory.totalAmountPaise, 75000);
    assert.equal(topCategory.percentage, 75);

    const secondCategory = statsRes.body.data.categories[1];
    assert.equal(secondCategory.slug, 'petrol-fuel');
    assert.equal(secondCategory.totalAmountPaise, 25000);
    assert.equal(secondCategory.percentage, 25);
  });
});
