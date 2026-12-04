import * as menstrualCycleService from '../services/menstrualCycle.service.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.getDashboard(req.user.id);
  return sendSuccess(res, {
    message: 'Menstrual cycle dashboard fetched',
    data,
  });
});

export const getCalendar = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.getCalendar(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Menstrual cycle calendar fetched',
    data,
  });
});

export const getInsights = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.getInsights(req.user.id);
  return sendSuccess(res, {
    message: 'Menstrual cycle insights fetched',
    data,
  });
});

export const listPeriods = asyncHandler(async (req, res) => {
  const result = await menstrualCycleService.listPeriods(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Period records fetched',
    data: result.items,
    meta: result.meta,
  });
});

export const createPeriod = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.createPeriod(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Period record saved',
    data,
  });
});

export const getPeriodById = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.getPeriodById(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Period record fetched',
    data,
  });
});

export const updatePeriod = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.updatePeriod(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Period record updated',
    data,
  });
});

export const deletePeriod = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.deletePeriod(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Period record deleted',
    data,
  });
});

export const listSymptoms = asyncHandler(async (req, res) => {
  const result = await menstrualCycleService.listSymptoms(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Daily symptom logs fetched',
    data: result.items,
    meta: result.meta,
  });
});

export const upsertSymptom = asyncHandler(async (req, res) => {
  const { item, updated } = await menstrualCycleService.upsertSymptom(req.user.id, req.body);
  if (updated) {
    return sendSuccess(res, {
      message: 'Daily symptom log updated',
      data: item,
    });
  }
  return sendCreated(res, {
    message: 'Daily symptom log saved',
    data: item,
  });
});

export const updateSymptom = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.updateSymptom(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Daily symptom log updated',
    data,
  });
});

export const deleteSymptom = asyncHandler(async (req, res) => {
  const data = await menstrualCycleService.deleteSymptom(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Daily symptom log deleted',
    data,
  });
});
