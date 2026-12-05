import * as personalHabitService from '../services/personalHabitService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createRecord = asyncHandler(async (req, res) => {
  const record = await personalHabitService.createRecord(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Personal habit record saved',
    data: record,
  });
});

export const listRecords = asyncHandler(async (req, res) => {
  const result = await personalHabitService.listRecords(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Personal habit records fetched',
    data: result.items,
    meta: {
      ...result.meta,
      partner: result.partner,
    },
  });
});

export const updateRecord = asyncHandler(async (req, res) => {
  const record = await personalHabitService.updateRecord(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Personal habit record updated',
    data: record,
  });
});

export const deleteRecord = asyncHandler(async (req, res) => {
  const result = await personalHabitService.deleteRecord(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Personal habit record deleted',
    data: result,
  });
});

export const getStatistics = asyncHandler(async (req, res) => {
  const stats = await personalHabitService.getStatistics(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Personal habit statistics fetched',
    data: stats,
  });
});
