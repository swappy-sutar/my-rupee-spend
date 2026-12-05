import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const DURATION_UNITS_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function parseDurationToMs(durationStr) {
  const match = /^(\d+)([smhd])$/.exec(String(durationStr).trim());
  if (!match) {
    return 30 * 24 * 60 * 60 * 1000;
  }
  const value = Number(match[1]);
  const unit = match[2];
  return value * DURATION_UNITS_MS[unit];
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

const JWT_ISSUER = 'my-rupee-spend';
const JWT_AUDIENCE = 'my-rupee-spend-api';
const JWT_ALGORITHM = 'HS256';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id || user._id.toString(),
      email: user.email,
      tokenVersion: user.tokenVersion,
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    }
  );
}

export function verifyAccessToken(token) {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (decoded?.type !== 'access') {
    throw new Error('Invalid access token type');
  }
  return decoded;
}

export function signRefreshToken({ userId, familyId, jti = crypto.randomUUID() }) {
  return jwt.sign(
    {
      sub: userId.toString(),
      familyId,
      jti,
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    }
  );
}

export function verifyRefreshToken(token) {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (decoded?.type !== 'refresh') {
    throw new Error('Invalid refresh token type');
  }
  return decoded;
}

export const REFRESH_COOKIE_NAME = 'refreshToken';

export function getRefreshCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: `${env.API_PREFIX}/auth`,
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  };
}

export function getClearRefreshCookieOptions() {
  const { maxAge: _maxAge, ...baseOptions } = getRefreshCookieOptions();
  return baseOptions;
}
