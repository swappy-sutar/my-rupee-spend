import {
  changeUserPassword,
  getCurrentUserProfile,
  loginUser,
  logoutAllSessions,
  logoutUser,
  refreshUserSession,
  registerUser,
  updateUserProfile,
} from '../services/authService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getClearRefreshCookieOptions,
  getRefreshCookieOptions,
  REFRESH_COOKIE_NAME,
} from '../utils/token.js';

function getRequestContext(req) {
  return {
    userAgent: req.get('user-agent') || null,
    ipAddress: req.ip || null,
  };
}

function buildAuthPayload(req, { accessToken, refreshToken, user }) {
  const isMobileClient = String(req.get('x-client-type') || '').toLowerCase() === 'mobile';
  return isMobileClient ? { accessToken, refreshToken, user } : { accessToken, user };
}

export const register = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, user } = await registerUser(req.body, getRequestContext(req));

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  return sendCreated(res, {
    message: 'User registered successfully',
    data: buildAuthPayload(req, { accessToken, refreshToken, user }),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, user } = await loginUser(req.body, getRequestContext(req));

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  return sendSuccess(res, {
    message: 'Login successful',
    data: buildAuthPayload(req, { accessToken, refreshToken, user }),
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
  const { accessToken, refreshToken, user } = await refreshUserSession(
    rawRefreshToken,
    getRequestContext(req)
  );

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  return sendSuccess(res, {
    message: 'Session refreshed successfully',
    data: buildAuthPayload(req, { accessToken, refreshToken, user }),
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
  await logoutUser(rawRefreshToken);

  res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

  return sendSuccess(res, {
    message: 'Logged out successfully',
    data: null,
  });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await logoutAllSessions(req.user.id);

  res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

  return sendSuccess(res, {
    message: 'Logged out from all devices successfully',
    data: null,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await getCurrentUserProfile(req.user.id);

  return sendSuccess(res, {
    message: 'User profile fetched successfully',
    data: user,
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user.id, req.body);

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: user,
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, user } = await changeUserPassword(
    req.user.id,
    req.body,
    getRequestContext(req)
  );

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  return sendSuccess(res, {
    message: 'Password changed successfully',
    data: buildAuthPayload(req, { accessToken, refreshToken, user }),
  });
});
