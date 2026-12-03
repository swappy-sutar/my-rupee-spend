import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ERROR_CODES, HTTP_STATUS } from '../constants/httpStatus.js';
import { AppError } from '../utils/AppError.js';

function normalizeError(err) {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return new AppError(
      'Request validation failed',
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      ERROR_CODES.VALIDATION_ERROR,
      details
    );
  }

  if (err instanceof mongoose.Error.CastError) {
    return new AppError(
      `Invalid ${err.path}: ${err.value}`,
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_ID
    );
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return new AppError(
      'Database validation failed',
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      ERROR_CODES.VALIDATION_ERROR,
      details
    );
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return new AppError(
      `Duplicate value for field(s): ${fields.join(', ') || 'unknown'}`,
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  return new AppError(
    env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error',
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    ERROR_CODES.INTERNAL_SERVER_ERROR
  );
}

export function errorHandler(err, req, res, _next) {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500) {
    console.error(`[ERROR] [${req.id}]`, err);
  }

  const response = {
    success: false,
    error: {
      code: normalized.code,
      message: normalized.message,
    },
    requestId: req.id,
  };

  if (normalized.details) {
    response.error.details = normalized.details;
  }

  if (env.NODE_ENV !== 'production' && err?.stack && normalized.statusCode >= 500) {
    response.error.stack = err.stack;
  }

  res.status(normalized.statusCode).json(response);
}
