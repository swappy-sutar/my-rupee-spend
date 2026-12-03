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
  { Income },
  { Budget },
  { getReportingPeriodRange, getZonedDateParts },
] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/Category.js'),
  import('../src/models/Expense.js'),
  import('../src/models/Income.js'),
  import('../src/models/Budget.js'),
  import('../src/utils/dateTz.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const categoriesStore = new Map();
const expensesStore = new Map();
const incomesStore = new Map();
const budgetsStore = new Map();

const objectId = () => crypto.randomBytes(12).toString('hex');

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, cond]) => {
    if (cond === undefined) return true;
    const itemVal = item[key];
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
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
  });
}

function runInMemoryAggregation(store, pipeline) {
  const matchStage = pipeline.find((s) => s.$match)?.$match || {};
  const groupStage = pipeline.find((s) => s.$group)?.$group || null;
  const sortStage = pipeline.find((s) => s.$sort)?.$sort || null;

  const matched = [...store.values()].filter((doc) => matchesFilter(doc, matchStage));
  if (!groupStage) return matched;

  const groups = new Map();
  for (const doc of matched) {
    let groupKey = null;
    if (groupStage._id && typeof groupStage._id === 'object' && groupStage._id.$dateToString) {
      const { format, date, timezone } = groupStage._id.$dateToString;
      const dateField = date.slice(1);
      const parts = getZonedDateParts(new Date(doc[dateField]), timezone || 'Asia/Kolkata');
      groupKey =
        format === '%Y-%m'
          ? `${parts.year}-${String(parts.month).padStart(2, '0')}`
          : `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
    } else if (typeof groupStage._id === 'string' && groupStage._id.startsWith('$')) {
      groupKey = String(doc[groupStage._id.slice(1)]);
    } else {
      groupKey = groupStage._id;
    }

    const entry = groups.get(groupKey) || { _id: groupKey };
    for (const [outField, expr] of Object.entries(groupStage)) {
      if (outField === '_id') continue;
      if (expr.$sum === 1) {
        entry[outField] = (entry[outField] || 0) + 1;
      } else if (typeof expr.$sum === 'string' && expr.$sum.startsWith('$')) {
        entry[outField] = (entry[outField] || 0) + (doc[expr.$sum.slice(1)] || 0);
      }
    }
    groups.set(groupKey, entry);
  }

  const results = [...groups.values()];
  if (sortStage) {
    const [[field, dir]] = Object.entries(sortStage);
    results.sort((a, b) => (a[field] < b[field] ? -1 * dir : a[field] > b[field] ? 1 * dir : 0));
  }
  return results;
}

function makeChainQuery(itemsOrItem, isSingle = false) {
  return {
    select() {
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    populate() {
      return this;
    },
    lean() {
      return Promise.resolve(itemsOrItem);
    },
    then(onFulfilled, onRejected) {
      return Promise.resolve(itemsOrItem).then(onFulfilled, onRejected);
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

describe('SpendWise Financial Dashboard & Date Boundary Analytics', () => {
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
    mock.method(Expense, 'aggregate', async (pipeline) => runInMemoryAggregation(expensesStore, pipeline));

    mock.method(Income, 'create', async (data) => {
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
      incomesStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Income, 'aggregate', async (pipeline) => runInMemoryAggregation(incomesStore, pipeline));

    mock.method(Budget, 'findOne', async (filter) => {
      return [...budgetsStore.values()].find((b) => matchesFilter(b, filter)) || null;
    });
    mock.method(Budget, 'findOneAndUpdate', async (filter, update) => {
      let existing = [...budgetsStore.values()].find((b) => matchesFilter(b, filter));
      if (!existing) {
        existing = {
          _id: objectId(),
          userId: String(filter.userId),
          categoryId: null,
          period: 'monthly',
          ...update.$set,
          toJSON() {
            return { ...this, id: this._id };
          },
        };
      } else {
        Object.assign(existing, update.$set);
      }
      budgetsStore.set(existing._id, existing);
      return existing;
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
    incomesStore.clear();
    budgetsStore.clear();
  });

  it('computes exact Asia/Kolkata UTC boundaries for all reporting periods', () => {
    const refNow = new Date('2026-12-03T10:00:00.000Z'); // Thu Dec 3, 2026 15:30 IST

    const today = getReportingPeriodRange('today', { now: refNow }, 'Asia/Kolkata');
    assert.equal(today.startYmd, '2026-12-03');
    assert.equal(today.endYmd, '2026-12-03');
    assert.equal(today.startUtc.toISOString(), '2026-12-02T18:30:00.000Z');
    assert.equal(today.dayCount, 1);

    const thisWeek = getReportingPeriodRange('this_week', { now: refNow }, 'Asia/Kolkata');
    assert.equal(thisWeek.startYmd, '2026-11-30');
    assert.equal(thisWeek.endYmd, '2026-12-06');
    assert.equal(thisWeek.dayCount, 7);

    const thisMonth = getReportingPeriodRange('this_month', { now: refNow }, 'Asia/Kolkata');
    assert.equal(thisMonth.startYmd, '2026-12-01');
    assert.equal(thisMonth.endYmd, '2026-12-31');
    assert.equal(thisMonth.startUtc.toISOString(), '2026-11-30T18:30:00.000Z');
    assert.equal(thisMonth.dayCount, 31);

    const lastMonth = getReportingPeriodRange('last_month', { now: refNow }, 'Asia/Kolkata');
    assert.equal(lastMonth.startYmd, '2026-11-01');
    assert.equal(lastMonth.endYmd, '2026-11-30');
    assert.equal(lastMonth.dayCount, 30);

    const thisYear = getReportingPeriodRange('this_year', { now: refNow }, 'Asia/Kolkata');
    assert.equal(thisYear.startYmd, '2026-01-01');
    assert.equal(thisYear.endYmd, '2026-12-31');
  });

  it('aggregates metrics, month comparison, budget, and all 5 charts across date ranges with user isolation', async () => {
    const userA = await registerTestUser('Aarav', 'aarav@example.com');
    const userB = await registerTestUser('Vikram', 'vikram@example.com');

    const catsA = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${userA.accessToken}`)
    ).body.data;
    const foodA = catsA.find((c) => c.slug === 'food-dining');
    const fuelA = catsA.find((c) => c.slug === 'petrol-fuel');
    const salaryA = catsA.find((c) => c.slug === 'salary');

    const catsB = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${userB.accessToken}`)
    ).body.data;
    const foodB = catsB.find((c) => c.slug === 'food-dining');

    // Set User A monthly budget: ₹10,000 (1000000 paise)
    const budgetRes = await request(app)
      .put('/api/v1/budgets/monthly')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ limitPaise: 1000000 });
    assert.equal(budgetRes.status, 200);

    // Record User A income in current month
    const incRes = await request(app)
      .post('/api/v1/incomes')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Monthly Salary',
        amountPaise: 5000000,
        categoryId: salaryA.id,
        incomeDate: new Date().toISOString(),
        paymentMethod: 'bank_transfer',
      });
    assert.equal(incRes.status, 201);

    // Record User A expenses in current month & last month
    const now = new Date();
    const lastMonthDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15, 6, 30));

    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Team Lunch',
        amountPaise: 150000,
        categoryId: foodA.id,
        paymentMethod: 'upi',
        expenseDate: now.toISOString(),
      });

    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Fuel',
        amountPaise: 50000,
        categoryId: fuelA.id,
        paymentMethod: 'credit_card',
        expenseDate: now.toISOString(),
      });

    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Last Month Groceries',
        amountPaise: 100000,
        categoryId: foodA.id,
        paymentMethod: 'upi',
        expenseDate: lastMonthDate.toISOString(),
      });

    // User B logs an expense that MUST NOT appear in User A's dashboard
    await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({
        title: 'User B Expense',
        amountPaise: 999900,
        categoryId: foodB.id,
        paymentMethod: 'cash',
        expenseDate: now.toISOString(),
      });

    // Test "this_month"
    const thisMonthRes = await request(app)
      .get('/api/v1/analytics/dashboard?period=this_month')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(thisMonthRes.status, 200);
    const d = thisMonthRes.body.data;
    assert.equal(d.metrics.totalIncomePaise, 5000000);
    assert.equal(d.metrics.totalExpensePaise, 200000);
    assert.equal(d.metrics.netSavingsPaise, 4800000);
    assert.equal(d.metrics.remainingBudgetPaise, 800000);
    assert.equal(d.metrics.highestCategory.slug, 'food-dining');
    assert.equal(d.comparison.currentMonthExpensePaise, 200000);
    assert.equal(d.comparison.previousMonthExpensePaise, 100000);
    assert.equal(d.comparison.expenseDeltaPaise, 100000);
    assert.equal(d.comparison.expenseDeltaPercent, 100);
    assert.equal(d.charts.weeklySpending.length, 7);
    assert.equal(d.charts.monthlyTrend.length, 6);
    assert.equal(d.charts.incomeVsExpense.length, 6);
    assert.equal(d.charts.categoryBreakdown.length, 2);

    // Test "last_month"
    const lastMonthRes = await request(app)
      .get('/api/v1/analytics/dashboard?period=last_month')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(lastMonthRes.status, 200);
    assert.equal(lastMonthRes.body.data.metrics.totalExpensePaise, 100000);
    assert.equal(lastMonthRes.body.data.metrics.totalIncomePaise, 0);

    // Test "custom" validation rejection
    const badCustom = await request(app)
      .get('/api/v1/analytics/dashboard?period=custom&startDate=2026-12-10&endDate=2026-12-01')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    assert.equal(badCustom.status, 422);
  });
});
