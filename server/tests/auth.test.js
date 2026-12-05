import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, beforeEach, describe, it, mock } from 'node:test';
import request from 'supertest';

// Ensure test environment configuration before importing app/env
process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.API_PREFIX = '/api/v1';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/spendwise_test';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_min_32_characters';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_min_32_characters';
process.env.BCRYPT_SALT_ROUNDS = '10';

const [{ default: app }, { User }, { RefreshToken }] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/User.js'),
  import('../src/models/RefreshToken.js'),
]);

const usersStore = new Map();
const tokensStore = new Map();

function makeUserRecord(doc) {
  const record = {
    _id: doc._id || crypto.randomBytes(12).toString('hex'),
    name: doc.name,
    email: doc.email.toLowerCase(),
    passwordHash: doc.passwordHash,
    avatarUrl: doc.avatarUrl ?? null,
    defaultCurrency: doc.defaultCurrency || 'INR',
    timezone: doc.timezone || 'Asia/Kolkata',
    tokenVersion: doc.tokenVersion ?? 0,
    isActive: doc.isActive ?? true,
    createdAt: doc.createdAt || new Date(),
    updatedAt: doc.updatedAt || new Date(),
    toJSON() {
      return {
        id: this._id,
        name: this.name,
        email: this.email,
        avatarUrl: this.avatarUrl,
        defaultCurrency: this.defaultCurrency,
        timezone: this.timezone,
        tokenVersion: this.tokenVersion,
        isActive: this.isActive,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt,
      };
    },
    async save() {
      this.updatedAt = new Date();
      usersStore.set(this._id, this);
      return this;
    },
  };
  return record;
}

function makeQuery(result) {
  return {
    _result: result,
    select() {
      return this;
    },
    lean() {
      return Promise.resolve(this._result ? { ...this._result } : null);
    },
    then(resolve, reject) {
      return Promise.resolve(this._result).then(resolve, reject);
    },
  };
}

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, val]) => {
    if (val === undefined) return true;
    return String(item[key]) === String(val);
  });
}

function extractRefreshCookie(res) {
  const cookies = res.headers['set-cookie'] || [];
  const raw = cookies.find((c) => c.startsWith('refreshToken='));
  return raw ? raw.split(';')[0] : null;
}

describe('SpendWise Authentication API (/api/v1)', () => {
  before(() => {
    mock.method(User, 'findOne', (filter) => {
      const found = [...usersStore.values()].find((u) => matchesFilter(u, filter)) || null;
      return makeQuery(found);
    });

    mock.method(User, 'findById', (id) => {
      const found = usersStore.get(String(id)) || null;
      return makeQuery(found);
    });

    mock.method(User, 'create', async (data) => {
      const record = makeUserRecord(data);
      usersStore.set(record._id, record);
      return record;
    });

    mock.method(User, 'findByIdAndUpdate', async (id, update) => {
      const user = usersStore.get(String(id));
      if (!user) return null;
      if (update?.$inc?.tokenVersion) {
        user.tokenVersion += update.$inc.tokenVersion;
      }
      user.updatedAt = new Date();
      return user;
    });

    mock.method(User, 'findOneAndUpdate', async (filter, update) => {
      const user = [...usersStore.values()].find((u) => matchesFilter(u, filter)) || null;
      if (!user) return null;
      if (update?.$set) {
        Object.assign(user, update.$set);
      }
      user.updatedAt = new Date();
      return user;
    });

    mock.method(RefreshToken, 'create', async (data) => {
      const record = {
        _id: crypto.randomBytes(12).toString('hex'),
        userId: String(data.userId),
        tokenHash: data.tokenHash,
        familyId: data.familyId,
        userAgent: data.userAgent ?? null,
        ipAddress: data.ipAddress ?? null,
        isRevoked: false,
        expiresAt: data.expiresAt,
        async save() {
          tokensStore.set(this.tokenHash, this);
          return this;
        },
      };
      tokensStore.set(record.tokenHash, record);
      return record;
    });

    mock.method(RefreshToken, 'findOne', async (filter) => {
      return [...tokensStore.values()].find((t) => matchesFilter(t, filter)) || null;
    });

    mock.method(RefreshToken, 'findOneAndUpdate', async (filter, update) => {
      const found =
        [...tokensStore.values()].find((t) => {
          if (filter.tokenHash !== undefined && t.tokenHash !== filter.tokenHash) return false;
          if (filter.isRevoked !== undefined && t.isRevoked !== filter.isRevoked) return false;
          if (filter.expiresAt?.$gt && !(t.expiresAt > filter.expiresAt.$gt)) return false;
          return true;
        }) || null;
      if (!found) return null;
      const snapshot = { ...found };
      if (update?.$set) {
        Object.assign(found, update.$set);
      } else {
        Object.assign(found, update);
      }
      return snapshot;
    });

    mock.method(RefreshToken, 'updateMany', async (filter, update) => {
      let modifiedCount = 0;
      for (const token of tokensStore.values()) {
        if (matchesFilter(token, filter)) {
          Object.assign(token, update);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });
  });

  after(() => {
    mock.restoreAll();
  });

  beforeEach(() => {
    usersStore.clear();
    tokensStore.clear();
  });

  it('registers a user, hashes password with bcrypt, sets HttpOnly cookie, and emits rate-limit headers', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Aarav Sharma',
      email: 'Aarav@Example.com',
      password: 'Password123',
      timezone: 'Asia/Kolkata',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.accessToken);
    assert.equal(res.body.data.user.email, 'aarav@example.com');
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.equal(res.body.data.refreshToken, undefined);

    // Rate limiting headers present
    assert.ok(res.headers['ratelimit-limit']);
    assert.ok(res.headers['ratelimit-remaining']);

    const setCookies = res.headers['set-cookie'] || [];
    const refreshCookieHeader = setCookies.find((c) => c.startsWith('refreshToken='));
    assert.ok(refreshCookieHeader);
    assert.match(refreshCookieHeader, /HttpOnly/i);
    assert.match(refreshCookieHeader, /SameSite=Lax/i);
    assert.match(refreshCookieHeader, /Path=\/api\/v1\/auth/i);

    const savedUser = [...usersStore.values()][0];
    assert.notEqual(savedUser.passwordHash, 'Password123');
    assert.match(savedUser.passwordHash, /^\$2[aby]\$/);

    // Duplicate registration returns 409
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Aarav Duplicate',
      email: 'aarav@example.com',
      password: 'Password123',
    });
    assert.equal(dupRes.status, 409);
  });

  it('rejects invalid payloads and mass-assignment fields', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
      tokenVersion: 99,
    });

    assert.equal(res.status, 422);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('logs in, enforces auth middleware, fetches/updates own profile, and isolates users', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Meera Nair',
      email: 'meera@example.com',
      password: 'Password123',
    });

    const user2Reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Vikram Rao',
      email: 'vikram@example.com',
      password: 'Password123',
    });
    const vikramToken = user2Reg.body.data.accessToken;

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'meera@example.com',
      password: 'WrongPassword1',
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'meera@example.com',
      password: 'Password123',
    });
    assert.equal(loginRes.status, 200);
    const meeraToken = loginRes.body.data.accessToken;

    // Unauthenticated profile request rejected
    const unauthMe = await request(app).get('/api/v1/users/me');
    assert.equal(unauthMe.status, 401);

    // Authenticated profile fetch returns only own user
    const meRes = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${meeraToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.email, 'meera@example.com');
    assert.equal(meRes.body.data.passwordHash, undefined);

    // Profile update modifies only authenticated user's record
    const updateRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${meeraToken}`)
      .send({ name: 'Meera K. Nair', timezone: 'UTC' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.name, 'Meera K. Nair');
    assert.equal(updateRes.body.data.timezone, 'UTC');

    // Vikram's profile remains completely untouched
    const vikramMe = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${vikramToken}`);
    assert.equal(vikramMe.status, 200);
    assert.equal(vikramMe.body.data.name, 'Vikram Rao');
    assert.equal(vikramMe.body.data.timezone, 'Asia/Kolkata');
  });

  it('rotates refresh tokens and revokes the entire token family on reuse', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Rohan Verma',
      email: 'rohan@example.com',
      password: 'Password123',
    });
    const initialCookie = extractRefreshCookie(regRes);
    assert.ok(initialCookie);

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [initialCookie]);
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.body.data.accessToken);
    const rotatedCookie = extractRefreshCookie(refreshRes);
    assert.ok(rotatedCookie);
    assert.notEqual(rotatedCookie, initialCookie);

    // Replay old initialCookie -> reuse detected -> 401 + family revoked
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [initialCookie]);
    assert.equal(reuseRes.status, 401);

    // Legitimate rotatedCookie is also revoked for safety
    const afterReuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [rotatedCookie]);
    assert.equal(afterReuseRes.status, 401);
  });

  it('changes password, invalidates old tokens, and supports logout and logout-all', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Kabir Joshi',
      email: 'kabir@example.com',
      password: 'Password123',
    });
    const oldAccessToken = regRes.body.data.accessToken;

    // Wrong current password rejected
    const badPwdRes = await request(app)
      .patch('/api/v1/users/me/password')
      .set('Authorization', `Bearer ${oldAccessToken}`)
      .send({ currentPassword: 'WrongPassword1', newPassword: 'NewPassword123' });
    assert.equal(badPwdRes.status, 401);

    // Valid password change issues new tokens and increments tokenVersion
    const pwdRes = await request(app)
      .patch('/api/v1/users/me/password')
      .set('Authorization', `Bearer ${oldAccessToken}`)
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword123' });
    assert.equal(pwdRes.status, 200);
    const newAccessToken = pwdRes.body.data.accessToken;
    const newCookie = extractRefreshCookie(pwdRes);
    assert.ok(newAccessToken);
    assert.ok(newCookie);

    // Old access token immediately invalid due to tokenVersion increment
    const oldTokenCheck = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${oldAccessToken}`);
    assert.equal(oldTokenCheck.status, 401);

    // Logout revokes current refresh cookie
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [newCookie]);
    assert.equal(logoutRes.status, 200);

    const refreshAfterLogout = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [newCookie]);
    assert.equal(refreshAfterLogout.status, 401);

    // Login with new password & test logout-all
    const loginNew = await request(app).post('/api/v1/auth/login').send({
      email: 'kabir@example.com',
      password: 'NewPassword123',
    });
    assert.equal(loginNew.status, 200);
    const latestAccess = loginNew.body.data.accessToken;

    const logoutAllRes = await request(app)
      .post('/api/v1/auth/logout-all')
      .set('Authorization', `Bearer ${latestAccess}`);
    assert.equal(logoutAllRes.status, 200);

    const afterLogoutAll = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${latestAccess}`);
    assert.equal(afterLogoutAll.status, 401);
  });
});
