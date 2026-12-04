import * as intimacyService from '../services/intimacyService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createRecord = asyncHandler(async (req, res) => {
  const record = await intimacyService.createRecord(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Intimacy record saved',
    data: record,
  });
});

export const listRecords = asyncHandler(async (req, res) => {
  const result = await intimacyService.listRecords(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Intimacy records fetched',
    data: result.items,
    meta: result.meta,
  });
});

export const getRecordById = asyncHandler(async (req, res) => {
  const record = await intimacyService.getRecordById(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Intimacy record fetched',
    data: record,
  });
});

export const updateRecord = asyncHandler(async (req, res) => {
  const record = await intimacyService.updateRecord(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Intimacy record updated',
    data: record,
  });
});

export const deleteRecord = asyncHandler(async (req, res) => {
  const result = await intimacyService.deleteRecord(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Intimacy record deleted',
    data: result,
  });
});

export const toggleSharing = asyncHandler(async (req, res) => {
  const record = await intimacyService.toggleRecordSharing(
    req.user.id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    message: 'Sharing visibility updated',
    data: record,
  });
});

export const getCalendar = asyncHandler(async (req, res) => {
  const data = await intimacyService.getCalendar(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Intimacy calendar fetched',
    data,
  });
});

export const getStatistics = asyncHandler(async (req, res) => {
  const data = await intimacyService.getStatistics(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Intimacy statistics fetched',
    data,
  });
});

export const getPrivacySettings = asyncHandler(async (req, res) => {
  const data = await intimacyService.getPrivacySettings(req.user.id);
  return sendSuccess(res, {
    message: 'Privacy settings fetched',
    data,
  });
});

export const updateConsent = asyncHandler(async (req, res) => {
  const data = await intimacyService.updateConsent(req.user.id, req.body);
  return sendSuccess(res, {
    message: 'Consent preferences updated',
    data,
  });
});

export const purgeSharedRecords = asyncHandler(async (req, res) => {
  const data = await intimacyService.purgeSharedRecords(req.user.id);
  return sendSuccess(res, {
    message: 'Shared records deleted',
    data,
  });
});

export const deleteAllPersonalRecords = asyncHandler(async (req, res) => {
  const data = await intimacyService.deleteAllPersonalRecords(req.user.id);
  return sendSuccess(res, {
    message: 'All personal records deleted',
    data,
  });
});

export const submitPartnerReview = asyncHandler(async (req, res) => {
  const record = await intimacyService.submitPartnerReview(
    req.user.id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    message: 'Partner review saved',
    data: record,
  });
});
