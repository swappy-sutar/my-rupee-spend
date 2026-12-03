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
  { Expense },
  { Budget },
  { RecurringExpense },
  { processDueRecurringExpenses },
  { getNextOccurrenceDate, getZonedYmd },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/Category.js'),
  import('../src/models/Expense.js'),
  import('../src/models/Budget.js'),
  import('../src/models/RecurringExpense.js'),
  import('../src/jobs/recurringExpenseJob.js'),
  import('../src/utils/recurringDates.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const categoriesStore = new Map();
const expensesStore = new Map();
const budgetsStore = new Map();
const recurringStore = new Map();

const objectId = () => crypto.randomBytes(12).toString('hex');

function evaluateCondition(itemVal, cond) {
  if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
    if ('$in' in cond) {
      return cond.$in.some((v) => String(v) === String(itemVal));
    }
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
    return evaluateCondition(item[key], cond);
  });
}

function makeChainQuery(itemsOrItem, isSingle = false) {
  const state = { populates: [] };
  const applyPopulate = (doc) => {
    if (!doc) return null;
    const cloned = { ...doc, save: doc.save, toJSON: doc.toJSON };
    for (const pop of state.populates) {
      if (pop === 'categoryId' && cloned.categoryId) {
        const cat = categoriesStore.get(String(cloned.categoryId));
        if (cat) cloned.categoryId = { ...cat.toJSON() };
      }
    }
    return cloned;
  };
  const resolve = () => (isSingle ? applyPopulate(itemsOrItem) : [...itemsOrItem].map(applyPopulate));

  return {
    select() {
      return this;
    },
    sort() {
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

describe('SpendWise Budgets & Recurring Expenses', () => {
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

    mock.method(Expense, 'create', async (data) => {
      if (data.occurrenceKey) {
        const dup = [...expensesStore.values()].find(
          (e) => String(e.createdBy) === String(data.createdBy) && e.occurrenceKey === data.occurrenceKey
        );
        if (dup) {
          const err = new Error('Duplicate occurrenceKey');
          err.code = 11000;
          throw err;
        }
      }
      const rec = {
        _id: objectId(),
        ...data,
        categoryId: String(data.categoryId),
        createdBy: String(data.createdBy),
        isDeleted: false,
        toJSON() {
          return { ...this, id: this._id };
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
    mock.method(Expense, 'aggregate', async (pipeline) => {
      const matchStage = pipeline.find((s) => s.$match)?.$match || {};
      const matched = [...expensesStore.values()].filter((e) => matchesFilter(e, matchStage));
      const grouped = new Map();
      for (const exp of matched) {
        const key = String(exp.categoryId);
        grouped.set(key, (grouped.get(key) || 0) + exp.amountPaise);
      }
      return [...grouped.entries()].map(([_id, totalPaise]) => ({ _id, totalPaise }));
    });

    mock.method(Budget, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        userId: String(data.userId),
        categoryId: data.categoryId ? String(data.categoryId) : null,
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          budgetsStore.set(this._id, this);
          return this;
        },
      };
      budgetsStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Budget, 'find', (filter) => {
      const list = [...budgetsStore.values()].filter((b) => matchesFilter(b, filter));
      return makeChainQuery(list, false);
    });
    mock.method(Budget, 'findOne', (filter) => {
      const found = [...budgetsStore.values()].find((b) => matchesFilter(b, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Budget, 'deleteOne', async (filter) => {
      for (const [id, b] of budgetsStore.entries()) {
        if (matchesFilter(b, filter)) {
          budgetsStore.delete(id);
          return { deletedCount: 1 };
        }
      }
      return { deletedCount: 0 };
    });

    mock.method(RecurringExpense, 'create', async (data) => {
      const rec = {
        _id: objectId(),
        ...data,
        userId: String(data.userId),
        categoryId: String(data.categoryId),
        isDeleted: false,
        toJSON() {
          return { ...this, id: this._id };
        },
        async save() {
          recurringStore.set(this._id, this);
          return this;
        },
      };
      recurringStore.set(rec._id, rec);
      return rec;
    });
    mock.method(RecurringExpense, 'find', (filter) => {
      const list = [...recurringStore.values()].filter((r) => matchesFilter(r, filter));
      return makeChainQuery(list, false);
    });
    mock.method(RecurringExpense, 'findOne', (filter) => {
      const found = [...recurringStore.values()].find((r) => matchesFilter(r, filter)) || null;
      return makeChainQuery(found, true);
    });
  });

  after(() => {
    mock.restoreAll();
  });

  beforeEach(() => {
    usersStore.clear();
    tokensStore.clear();
    categoriesStore.clear();
    expensesStore.clear();
    budgetsStore.clear();
    recurringStore.clear();
  });

  it('computes month-end and leap-year recurring date boundaries in Asia/Kolkata', () => {
    // Jan 31, 2026 noon IST -> Feb 28, 2026 (non-leap year)
    const jan31 = new Date('2026-01-31T06:30:00.000Z');
    const feb28 = getNextOccurrenceDate(jan31, 'monthly', 'Asia/Kolkata');
    assert.equal(getZonedYmd(feb28, 'Asia/Kolkata'), '2026-02-28');

    // Jan 31, 2024 noon IST -> Feb 29, 2024 (leap year)
    const jan31Leap = new Date('2024-01-31T06:30:00.000Z');
    const feb29 = getNextOccurrenceDate(jan31Leap, 'monthly', 'Asia/Kolkata');
    assert.equal(getZonedYmd(feb29, 'Asia/Kolkata'), '2024-02-29');

    // Feb 29, 2024 yearly -> Feb 28, 2025
    const nextYear = getNextOccurrenceDate(feb29, 'yearly', 'Asia/Kolkata');
    assert.equal(getZonedYmd(nextYear, 'Asia/Kolkata'), '2025-02-28');

    // Weekly
    const dec3 = new Date('2026-12-03T06:30:00.000Z');
    assert.equal(getZonedYmd(getNextOccurrenceDate(dec3, 'weekly', 'Asia/Kolkata'), 'Asia/Kolkata'), '2026-12-10');
  });

  it('prevents duplicate expense generation when scheduled job runs multiple times', async () => {
    const { accessToken, user } = await registerUser('Aarav', 'aarav@example.com');
    const cats = (
      await request(app)
        .get('/api/v1/categories?type=expense')
        .set('Authorization', `Bearer ${accessToken}`)
    ).body.data;
    const rentCat = cats.find((c) => c.slug === 'rent');

    const startDate = new Date();
    const recRes = await request(app)
      .post('/api/v1/recurring-expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'House Rent',
        amountPaise: 1500000,
        categoryId: rentCat.id,
        paymentMethod: 'bank_transfer',
        frequency: 'monthly',
        startDate: startDate.toISOString(),
      });
    assert.equal(recRes.status, 201);
    const recId = recRes.body.data.id;

    // Run 1: generates exactly 1 expense
    const run1 = await request(app)
      .post('/api/v1/recurring-expenses/process')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(run1.status, 200);
    assert.equal(run1.body.data.createdCount, 1);

    // Run 2 & Run 3 immediately: generates 0 duplicates
    const run2 = await request(app)
      .post('/api/v1/recurring-expenses/process')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(run2.body.data.createdCount, 0);

    // Simulate crash recovery where nextRunAt wasn't persisted yet for the same occurrence date
    const storedRule = recurringStore.get(recId);
    storedRule.nextRunAt = startDate;
    const crashRecoveryRun = await processDueRecurringExpenses({
      asOfDate: new Date(startDate.getTime() + 60000),
      userId: user.id,
    });
    assert.equal(crashRecoveryRun.createdCount, 0);
    assert.equal(crashRecoveryRun.skippedDuplicateCount, 1);
    assert.equal(expensesStore.size, 1);
  });

  it('tracks budgets, utilization %, remaining amounts, and spending alerts', async () => {
    const { accessToken } = await registerUser('Meera', 'meera@example.com');
    const cats = (
      await request(app)
        .get('/api/v1/categories?type=expense')
        .set('Authorization', `Bearer ${accessToken}`)
    ).body.data;
    const foodCat = cats.find((c) => c.slug === 'food-dining');

    // Create category budget (₹2,000, alert at 80%)
    const bgRes = await request(app)
      .post('/api/v1/budgets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Monthly Food Cap',
        categoryId: foodCat.id,
        period: 'monthly',
        limitPaise: 200000,
        alertThresholdPercent: 80,
      });
    assert.equal(bgRes.status, 201);
    const budgetId = bgRes.body.data.id;

    // Duplicate active category+period budget rejected (409)
    const dupBg = await request(app)
      .post('/api/v1/budgets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        categoryId: foodCat.id,
        period: 'monthly',
        limitPaise: 300000,
      });
    assert.equal(dupBg.status, 409);

    // Spend ₹1,700 (85% -> warning alert)
    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Groceries & Dinner',
        amountPaise: 170000,
        categoryId: foodCat.id,
        paymentMethod: 'upi',
        expenseDate: new Date().toISOString(),
      });

    const warnCheck = await request(app)
      .get('/api/v1/budgets')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(warnCheck.status, 200);
    assert.equal(warnCheck.body.data.budgets[0].utilizationPercent, 85);
    assert.equal(warnCheck.body.data.budgets[0].remainingPaise, 30000);
    assert.equal(warnCheck.body.data.budgets[0].alertState, 'warning');
    assert.equal(warnCheck.body.data.alerts.length, 1);

    // Spend another ₹500 (110% -> exceeded alert)
    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Cafe',
        amountPaise: 50000,
        categoryId: foodCat.id,
        paymentMethod: 'upi',
        expenseDate: new Date().toISOString(),
      });

    const exceededCheck = await request(app)
      .get('/api/v1/budgets')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(exceededCheck.body.data.budgets[0].utilizationPercent, 110);
    assert.equal(exceededCheck.body.data.budgets[0].remainingPaise, -20000);
    assert.equal(exceededCheck.body.data.budgets[0].alertState, 'exceeded');

    // Edit & Delete budget
    const editRes = await request(app)
      .patch(`/api/v1/budgets/${budgetId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ limitPaise: 300000 });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.data.limitPaise, 300000);

    const delRes = await request(app)
      .delete(`/api/v1/budgets/${budgetId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(delRes.status, 200);
  });
});
