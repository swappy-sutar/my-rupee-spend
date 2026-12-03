import { ERROR_CODES } from '../constants/httpStatus.js';
import { User } from '../models/User.js';
import { UnauthorizedError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/token.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authorization header missing or malformed');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new UnauthorizedError('Access token is missing');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Access token expired', ERROR_CODES.TOKEN_EXPIRED);
    }
    throw new UnauthorizedError('Invalid access token');
  }

  const user = await User.findOne({ _id: decoded.sub, isActive: true });
  if (!user || user.tokenVersion !== decoded.tokenVersion) {
    throw new UnauthorizedError('Session is no longer valid');
  }

  req.user = user.toJSON();
  next();
});
