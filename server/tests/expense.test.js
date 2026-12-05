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
] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
  import('../src/models/Category.js'),
  import('../src/models/Trip.js'),
  import('../src/models/Expense.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();
const categoriesStore = new Map();
const tripsStore = new Map();
const expensesStore = new Map();

const objectId = () => crypto.randomBytes(12).toString('hex');

function evaluateCondition(itemVal, cond) {
  if (cond instanceof RegExp) {
    return cond.test(String(itemVal ?? ''));
  }
  if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
    if ('$in' in cond) {
      return cond.$in.some((v) => String(v) === String(itemVal));
    }
    if ('$gte' in cond || '$lte' in cond) {
      const numericItem = itemVal instanceof Date ? itemVal.getTime() : Number(itemVal);
      if ('$gte' in cond) {
        const minVal = cond.$gte instanceof Date ? cond.$gte.getTime() : Number(cond.$gte);
        if (numericItem < minVal) return false;
      }
      if ('$lte' in cond) {
        const maxVal = cond.$lte instanceof Date ? cond.$lte.getTime() : Number(cond.$lte);
        if (numericItem > maxVal) return false;
      }
      return true;
    }
    if ('$elemMatch' in cond && Array.isArray(itemVal)) {
      return itemVal.some((el) => matchesMongoFilter(el, cond.$elemMatch));
    }
  }
  if (cond === null) {
    return itemVal === null || itemVal === undefined;
  }
  return String(itemVal) === String(cond);
}

function matchesMongoFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, cond]) => {
    if (cond === undefined) return true;
    if (key === '$or') {
      return cond.some((sub) => matchesMongoFilter(item, sub));
    }
    if (key === '$and') {
      return cond.every((sub) => matchesMongoFilter(item, sub));
    }
    return evaluateCondition(item[key], cond);
  });
}

function makeChainQuery(itemsOrItem, isSingle = false) {
  const state = {
    sortSpec: null,
    skipVal: 0,
    limitVal: null,
    populates: [],
  };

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

    return list.map((item) => {
      const cloned = { ...item, save: item.save, toJSON: item.toJSON };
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
    });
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
    createdAt: new Date(),
    updatedAt: new Date(),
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
    createdAt: new Date(),
    updatedAt: new Date(),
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
      this.updatedAt = new Date();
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
    tripId: doc.tripId ? String(doc.tripId) : null,
    sharedTripId: doc.sharedTripId ? String(doc.sharedTripId) : null,
    createdBy: String(doc.createdBy),
    isDeleted: Boolean(doc.isDeleted),
    createdAt: doc.createdAt || new Date(),
    updatedAt: doc.updatedAt || new Date(),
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
      this.updatedAt = new Date();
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

describe('SpendWise Expense Management API (/api/v1/expenses)', () => {
  before(() => {
    mock.method(User, 'findOne', (filter) => {
      const found = [...usersStore.values()].find((u) => matchesMongoFilter(u, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(User, 'findById', (id) => makeChainQuery(usersStore.get(String(id)) || null, true));
    mock.method(User, 'create', async (data) => {
      const record = makeUserRecord(data);
      usersStore.set(record._id, record);
      return record;
    });

    mock.method(RefreshToken, 'create', async (data) => {
      const record = { ...data, _id: objectId(), isRevoked: false };
      tokensStore.set(record.tokenHash, record);
      return record;
    });

    mock.method(Category, 'countDocuments', async (filter) => {
      return [...categoriesStore.values()].filter((c) => matchesMongoFilter(c, filter)).length;
    });
    mock.method(Category, 'insertMany', async (docs) => {
      return docs.map((d) => {
        const rec = makeCategoryRecord(d);
        categoriesStore.set(rec._id, rec);
        return rec;
      });
    });
    mock.method(Category, 'find', (filter) => {
      const list = [...categoriesStore.values()].filter((c) => matchesMongoFilter(c, filter));
      return makeChainQuery(list, false);
    });
    mock.method(Category, 'findOne', (filter) => {
      const found = [...categoriesStore.values()].find((c) => matchesMongoFilter(c, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Category, 'create', async (data) => {
      const rec = makeCategoryRecord(data);
      categoriesStore.set(rec._id, rec);
      return rec;
    });

    mock.method(Trip, 'findOne', (filter) => {
      const found = [...tripsStore.values()].find((t) => matchesMongoFilter(t, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Trip, 'find', (filter) => {
      const list = [...tripsStore.values()].filter((t) => matchesMongoFilter(t, filter));
      return makeChainQuery(list, false);
    });

    mock.method(Expense, 'create', async (data) => {
      const rec = makeExpenseRecord(data);
      expensesStore.set(rec._id, rec);
      return rec;
    });
    mock.method(Expense, 'findById', (id) => {
      return makeChainQuery(expensesStore.get(String(id)) || null, true);
    });
    mock.method(Expense, 'findOne', (filter) => {
      const found = [...expensesStore.values()].find((e) => matchesMongoFilter(e, filter)) || null;
      return makeChainQuery(found, true);
    });
    mock.method(Expense, 'find', (filter) => {
      const list = [...expensesStore.values()].filter((e) => matchesMongoFilter(e, filter));
      return makeChainQuery(list, false);
    });
    mock.method(Expense, 'countDocuments', async (filter) => {
      return [...expensesStore.values()].filter((e) => matchesMongoFilter(e, filter)).length;
    });
    mock.method(Expense, 'aggregate', async (pipeline) => {
      const matchStage = pipeline.find((s) => s.$match)?.$match || {};
      const matched = [...expensesStore.values()].filter((e) => matchesMongoFilter(e, matchStage));
      const totalAmountPaise = matched.reduce((sum, e) => sum + e.amountPaise, 0);
      return matched.length > 0 ? [{ _id: null, totalAmountPaise }] : [];
    });
    mock.method(Expense, 'exists', async (filter) => {
      return [...expensesStore.values()].some((e) => matchesMongoFilter(e, filter));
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
    expensesStore.clear();
  });

  it('performs full CRUD for private expenses and rejects invalid inputs', async () => {
    const { accessToken, user } = await registerTestUser('Aarav', 'aarav@example.com');

    const catRes = await request(app)
      .get('/api/v1/categories')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(catRes.status, 200);
    assert.ok(catRes.body.data.length >= 8);
    const foodCategory = catRes.body.data[0];

    // Reject float paise and mass-assignment fields
    const invalidRes = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Invalid Float',
        amountPaise: 125.5,
        categoryId: foodCategory.id,
        paymentMethod: 'upi',
        createdBy: objectId(),
      });
    assert.equal(invalidRes.status, 422);

    // Create valid expense
    const createRes = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Filter Coffee & Masala Dosa',
        amountPaise: 18550,
        categoryId: foodCategory.id,
        description: 'Breakfast near Indiranagar',
        expenseDate: '2026-12-03T04:00:00.000Z',
        paymentMethod: 'upi',
        notes: 'Paid via GPay',
      });
    assert.equal(createRes.status, 201);
    const created = createRes.body.data;
    assert.equal(created.amountPaise, 18550);
    assert.equal(created.createdBy, user.id);
    assert.equal(created.category.id, foodCategory.id);

    // View details
    const detailRes = await request(app)
      .get(`/api/v1/expenses/${created.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.notes, 'Paid via GPay');

    // Edit expense
    const editRes = await request(app)
      .patch(`/api/v1/expenses/${created.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Filter Coffee & Dosa Updated',
        amountPaise: 21000,
        paymentMethod: 'credit_card',
      });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.data.amountPaise, 21000);
    assert.equal(editRes.body.data.paymentMethod, 'credit_card');

    // Soft-delete expense -> subsequent GET returns 404
    const delRes = await request(app)
      .delete(`/api/v1/expenses/${created.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(delRes.status, 200);

    const afterDelRes = await request(app)
      .get(`/api/v1/expenses/${created.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(afterDelRes.status, 404);
  });

  it('prevents users from accessing or modifying another user private expenses', async () => {
    const userA = await registerTestUser('User A', 'usera@example.com');
    const userB = await registerTestUser('User B', 'userb@example.com');

    const catA = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${userA.accessToken}`)
    ).body.data[0];

    const catB = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${userB.accessToken}`)
    ).body.data[0];

    // User B cannot attach User A's category ID
    const crossCatRes = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({
        title: 'Cross Category Attempt',
        amountPaise: 5000,
        categoryId: catA.id,
        paymentMethod: 'cash',
      });
    assert.equal(crossCatRes.status, 400);

    const expARes = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Private Medical Bill',
        amountPaise: 450000,
        categoryId: catA.id,
        paymentMethod: 'debit_card',
      });
    const expAId = expARes.body.data.id;

    // User B cannot see User A's expense in listing
    const listB = await request(app)
      .get('/api/v1/expenses')
      .set('Authorization', `Bearer ${userB.accessToken}`);
    assert.equal(listB.status, 200);
    assert.equal(listB.body.data.length, 0);

    // User B gets 403 on GET / PATCH / DELETE of User A's private expense
    const getB = await request(app)
      .get(`/api/v1/expenses/${expAId}`)
      .set('Authorization', `Bearer ${userB.accessToken}`);
    assert.equal(getB.status, 403);

    const patchB = await request(app)
      .patch(`/api/v1/expenses/${expAId}`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ title: 'Tampered', categoryId: catB.id });
    assert.equal(patchB.status, 403);

    const delB = await request(app)
      .delete(`/api/v1/expenses/${expAId}`)
      .set('Authorization', `Bearer ${userB.accessToken}`);
    assert.equal(delB.status, 403);
  });

  it('supports authorized shared trip expenses and blocks unauthorized users', async () => {
    const owner = await registerTestUser('Owner', 'owner@example.com');
    const partner = await registerTestUser('Partner', 'partner@example.com');
    const outsider = await registerTestUser('Outsider', 'outsider@example.com');

    const sharedTripId = objectId();
    tripsStore.set(sharedTripId, {
      _id: sharedTripId,
      ownerId: owner.user.id,
      title: 'Coorg Trip',
      destination: 'Coorg',
      tripType: 'shared',
      startDate: new Date('2026-12-01T00:00:00.000Z'),
      endDate: new Date('2026-12-04T00:00:00.000Z'),
      participants: [
        { userId: owner.user.id, role: 'owner', status: 'active' },
        { userId: partner.user.id, role: 'member', status: 'active' },
      ],
      isDeleted: false,
    });

    const partnerCat = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${partner.accessToken}`)
    ).body.data[0];

    // Outsider cannot log an expense into the shared trip
    const outsiderCat = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${outsider.accessToken}`)
    ).body.data[0];

    const outsiderCreate = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${outsider.accessToken}`)
      .send({
        title: 'Unauthorized Entry',
        amountPaise: 10000,
        categoryId: outsiderCat.id,
        paymentMethod: 'cash',
        sharedTripId,
      });
    assert.equal(outsiderCreate.status, 403);

    // Partner logs shared trip expense
    const partnerCreate = await request(app)
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${partner.accessToken}`)
      .send({
        title: 'Homestay Booking',
        amountPaise: 650000,
        categoryId: partnerCat.id,
        paymentMethod: 'bank_transfer',
        sharedTripId,
      });
    assert.equal(partnerCreate.status, 201);
    const sharedExpenseId = partnerCreate.body.data.id;

    // Owner sees it in their list and can view/edit/delete it
    const ownerList = await request(app)
      .get('/api/v1/expenses')
      .set('Authorization', `Bearer ${owner.accessToken}`);
    assert.equal(ownerList.status, 200);
    assert.equal(ownerList.body.data.length, 1);
    assert.equal(ownerList.body.data[0].id, sharedExpenseId);

    // Outsider cannot view it
    const outsiderView = await request(app)
      .get(`/api/v1/expenses/${sharedExpenseId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    assert.equal(outsiderView.status, 403);

    // Trip owner can delete the shared trip expense
    const ownerDel = await request(app)
      .delete(`/api/v1/expenses/${sharedExpenseId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`);
    assert.equal(ownerDel.status, 200);
  });

  it('supports search, category/payment/IST-date filters, sorting, and pagination', async () => {
    const { accessToken } = await registerTestUser('Tester', 'tester@example.com');
    const categories = (
      await request(app)
        .get('/api/v1/categories')
        .set('Authorization', `Bearer ${accessToken}`)
    ).body.data;

    const expenseCats = categories.filter((c) => c.type === 'expense');
    const foodCat = expenseCats.find((c) => c.slug === 'food-dining') || expenseCats[0];
    const transportCat =
      expenseCats.find((c) => c.slug === 'travel') ||
      expenseCats.find((c) => c.id !== foodCat?.id) ||
      expenseCats[0];

    const seedPayloads = [
      {
        title: 'Metro Pass (Monthly)',
        amountPaise: 50000,
        categoryId: transportCat.id,
        paymentMethod: 'upi',
        expenseDate: '2026-12-01T10:00:00.000Z', // Dec 1 IST
        description: 'Namma Metro card',
      },
      {
        title: 'Late Night Biryani',
        amountPaise: 32000,
        categoryId: foodCat.id,
        paymentMethod: 'cash',
        expenseDate: '2026-12-01T19:00:00.000Z', // 2026-12-02 00:30 IST!
        description: 'Midnight snack',
      },
      {
        title: 'Airport Cab',
        amountPaise: 120000,
        categoryId: transportCat.id,
        paymentMethod: 'credit_card',
        expenseDate: '2026-12-02T08:00:00.000Z', // Dec 2 IST
        description: 'Uber ride',
      },
      {
        title: 'Grocery Store',
        amountPaise: 85000,
        categoryId: foodCat.id,
        paymentMethod: 'other',
        expenseDate: '2026-12-03T06:00:00.000Z', // Dec 3 IST
        notes: 'Fresh vegetables',
      },
    ];

    for (const item of seedPayloads) {
      const r = await request(app)
        .post('/api/v1/expenses')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(item);
      assert.equal(r.status, 201);
    }

    // Search with regex special characters
    const searchRes = await request(app)
      .get('/api/v1/expenses?search=(Monthly)')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].title, 'Metro Pass (Monthly)');

    // Filter by IST date boundary (2026-12-02 IST includes 2026-12-01T19:00Z + 2026-12-02T08:00Z)
    const istDateRes = await request(app)
      .get('/api/v1/expenses?startDate=2026-12-02&endDate=2026-12-02')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(istDateRes.status, 200);
    assert.equal(istDateRes.body.data.length, 2);
    assert.equal(istDateRes.body.meta.filteredTotalPaise, 152000);

    // Filter by category and paymentMethod
    const catPayRes = await request(app)
      .get(`/api/v1/expenses?categoryId=${transportCat.id}&paymentMethod=credit_card`)
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(catPayRes.status, 200);
    assert.equal(catPayRes.body.data.length, 1);
    assert.equal(catPayRes.body.data[0].title, 'Airport Cab');

    // Sort by amountPaise desc + paginate limit=2 page=2
    const page2Res = await request(app)
      .get('/api/v1/expenses?sortBy=amountPaise&sortOrder=desc&page=2&limit=2')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(page2Res.status, 200);
    assert.equal(page2Res.body.meta.total, 4);
    assert.equal(page2Res.body.meta.totalPages, 2);
    assert.equal(page2Res.body.meta.hasPrevPage, true);
    assert.equal(page2Res.body.meta.hasNextPage, false);
    assert.equal(page2Res.body.data[0].amountPaise, 50000);
    assert.equal(page2Res.body.data[1].amountPaise, 32000);
  });
});
