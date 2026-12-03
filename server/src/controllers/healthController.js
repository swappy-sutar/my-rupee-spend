import { HTTP_STATUS } from '../constants/httpStatus.js';
import { getHealthStatus } from '../services/healthService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const checkHealth = asyncHandler(async (req, res) => {
  const health = getHealthStatus();
  const statusCode = health.database.isConnected
    ? HTTP_STATUS.OK
    : HTTP_STATUS.SERVICE_UNAVAILABLE;

  return sendSuccess(res, {
    statusCode,
    message: health.database.isConnected ? 'Service is healthy' : 'Database unavailable',
    data: health,
  });
});
