import { getDbStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { APP_NAME } from '../constants/appConstants.js';

export function getHealthStatus() {
  const db = getDbStatus();

  return {
    service: APP_NAME,
    status: db.isConnected ? 'healthy' : 'degraded',
    environment: env.NODE_ENV,
    timezone: env.DEFAULT_TIMEZONE,
    currency: env.DEFAULT_CURRENCY,
    uptimeSeconds: Math.floor(process.uptime()),
    timestampUtc: new Date().toISOString(),
    database: db,
  };
}
