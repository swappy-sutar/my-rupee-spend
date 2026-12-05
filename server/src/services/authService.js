import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../constants/httpStatus.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { User } from '../models/User.js';
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/AppError.js';
import {
  hashToken,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/token.js';

function sanitizeUser(userDoc) {
  return userDoc.toJSON();
}

async function issueSessionTokens(user, { familyId = crypto.randomUUID(), userAgent = null, ipAddress = null } = {}) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken({
    userId: user._id,
    familyId,
  });

  const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    familyId,
    userAgent,
    ipAddress,
    expiresAt,
  });

  return { accessToken, refreshToken };
}

export async function registerUser({ name, email, password, gender, timezone }, context = {}) {
  const existingUser = await User.findOne({ email }).lean();
  if (existingUser) {
    throw new ConflictError('An account with this email already exists', ERROR_CODES.DUPLICATE_RESOURCE);
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    passwordHash,
    gender: gender || null,
    timezone: timezone || env.DEFAULT_TIMEZONE,
    defaultCurrency: env.DEFAULT_CURRENCY,
  });

  const tokens = await issueSessionTokens(user, context);

  return {
    ...tokens,
    user: sanitizeUser(user),
  };
}

export async function loginUser({ email, password }, context = {}) {
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !user.isActive) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const tokens = await issueSessionTokens(user, context);

  return {
    ...tokens,
    user: sanitizeUser(user),
  };
}

export async function refreshUserSession(rawRefreshToken, context = {}) {
  if (!rawRefreshToken) {
    throw new UnauthorizedError('Refresh token is missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch (err) {
    const code = err?.name === 'TokenExpiredError' ? ERROR_CODES.TOKEN_EXPIRED : ERROR_CODES.UNAUTHORIZED;
    throw new UnauthorizedError('Invalid or expired refresh token', code);
  }

  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await RefreshToken.findOne({ tokenHash });

  if (!storedToken) {
    // Unknown token with valid signature: revoke family if present
    if (decoded?.familyId) {
      await RefreshToken.updateMany({ familyId: decoded.familyId }, { isRevoked: true });
    }
    throw new UnauthorizedError('Refresh token is invalid');
  }

  if (storedToken.isRevoked || storedToken.expiresAt.getTime() <= Date.now()) {
    // Reuse detection: revoke entire token family
    await RefreshToken.updateMany({ familyId: storedToken.familyId }, { isRevoked: true });
    throw new UnauthorizedError('Refresh token has been revoked');
  }

  const user = await User.findById(storedToken.userId);
  if (!user || !user.isActive) {
    await RefreshToken.updateMany({ familyId: storedToken.familyId }, { isRevoked: true });
    throw new UnauthorizedError('User account is inactive or missing');
  }

  // Rotate: revoke current token and issue replacement in the same family
  storedToken.isRevoked = true;
  await storedToken.save();

  const tokens = await issueSessionTokens(user, {
    ...context,
    familyId: storedToken.familyId,
  });

  return {
    ...tokens,
    user: sanitizeUser(user),
  };
}

export async function logoutUser(rawRefreshToken, userId = null) {
  if (!rawRefreshToken) {
    return;
  }

  const tokenHash = hashToken(rawRefreshToken);
  const query = userId ? { tokenHash, userId } : { tokenHash };
  const storedToken = await RefreshToken.findOne(query);

  if (storedToken) {
    await RefreshToken.updateMany(
      { userId: storedToken.userId, familyId: storedToken.familyId },
      { isRevoked: true }
    );
  }
}

export async function logoutAllSessions(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { tokenVersion: 1 } },
    { new: true }
  );

  if (!user) {
    throw new NotFoundError('User not found');
  }

  await RefreshToken.updateMany({ userId, isRevoked: false }, { isRevoked: true });
}

export async function getCurrentUserProfile(userId) {
  const user = await User.findOne({ _id: userId, isActive: true });
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return sanitizeUser(user);
}

export async function updateUserProfile(userId, updates) {
  const allowedUpdates = {};
  if (updates.name !== undefined) allowedUpdates.name = updates.name;
  if (updates.avatarUrl !== undefined) allowedUpdates.avatarUrl = updates.avatarUrl;
  if (updates.timezone !== undefined) allowedUpdates.timezone = updates.timezone;
  if (updates.gender !== undefined) allowedUpdates.gender = updates.gender;

  const user = await User.findOneAndUpdate(
    { _id: userId, isActive: true },
    { $set: allowedUpdates },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return sanitizeUser(user);
}

export async function changeUserPassword(
  userId,
  { currentPassword, newPassword },
  context = {}
) {
  const user = await User.findOne({ _id: userId, isActive: true }).select('+passwordHash');
  if (!user) {
    throw new NotFoundError('User not found');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  user.tokenVersion += 1;
  await user.save();

  // Revoke all old refresh tokens and issue a fresh session for current device
  await RefreshToken.updateMany({ userId: user._id, isRevoked: false }, { isRevoked: true });
  const tokens = await issueSessionTokens(user, context);

  return {
    ...tokens,
    user: sanitizeUser(user),
  };
}
