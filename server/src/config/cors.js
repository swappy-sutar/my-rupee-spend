import { env } from './env.js';
import { ForbiddenError } from '../utils/AppError.js';

const PROD_DEFAULT_ORIGINS = ['https://my-rupee-spend.onrender.com'];

const allowedOrigins = Array.from(
  new Set([
    ...env.CLIENT_URL.split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    ...(env.NODE_ENV === 'production' ? PROD_DEFAULT_ORIGINS : []),
  ])
);

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl/Postman/health probes) with no Origin header
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new ForbiddenError(`CORS policy blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key', 'X-Request-Id'],
};
