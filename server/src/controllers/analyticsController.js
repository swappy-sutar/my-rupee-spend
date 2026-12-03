import { getDashboardAnalytics } from '../services/analyticsService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await getDashboardAnalytics(
    req.user.id,
    req.query,
    req.user.timezone
  );

  return sendSuccess(res, {
    message: 'Dashboard analytics fetched successfully',
    data,
  });
});
