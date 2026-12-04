import * as partnerMoneyService from '../services/partnerMoneyService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listPartners = asyncHandler(async (req, res) => {
  const partners = await partnerMoneyService.listConnectedPartners(req.user.id);
  res.json({ success: true, data: { partners } });
});

export const connectPartner = asyncHandler(async (req, res) => {
  const result = await partnerMoneyService.connectPartnerByEmail(req.user.id, req.body.email);
  res.status(result.alreadyConnected ? 200 : 201).json({
    success: true,
    message: result.alreadyConnected ? 'Partner is already connected' : 'Partner connected',
    data: result,
  });
});

export const createTransfer = asyncHandler(async (req, res) => {
  const idempotencyKey = req.body.idempotencyKey || req.headers['x-idempotency-key'];
  const transfer = await partnerMoneyService.createPartnerTransfer(req.user.id, {
    ...req.body,
    ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : {}),
  });
  res.status(201).json({
    success: true,
    message: 'Partner money transfer recorded',
    data: { transfer },
  });
});

export const listTransfers = asyncHandler(async (req, res) => {
  const data = await partnerMoneyService.listPartnerTransfers(req.user.id, {
    ...req.query,
    timezone: req.user.timezone || 'Asia/Kolkata',
  });
  res.json({ success: true, data });
});

export const getTransferDetail = asyncHandler(async (req, res) => {
  const data = await partnerMoneyService.getPartnerTransferDetail(req.user.id, req.params.id);
  res.json({ success: true, data });
});

export const createRepayment = asyncHandler(async (req, res) => {
  const idempotencyKey = req.body.idempotencyKey || req.headers['x-idempotency-key'];
  const result = await partnerMoneyService.recordPartnerRepayment(req.user.id, req.params.id, {
    ...req.body,
    ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : {}),
  });
  res.status(result.idempotentReplay ? 200 : 201).json({
    success: true,
    message: 'Repayment recorded',
    data: result,
  });
});

export const listRepayments = asyncHandler(async (req, res) => {
  const repayments = await partnerMoneyService.listTransferRepayments(req.user.id, req.params.id);
  res.json({ success: true, data: { repayments } });
});

export const updateTransfer = asyncHandler(async (req, res) => {
  const transfer = await partnerMoneyService.updatePartnerTransfer(
    req.user.id,
    req.params.id,
    req.body
  );
  res.json({
    success: true,
    message: 'Transfer updated',
    data: { transfer },
  });
});

export const deleteTransfer = asyncHandler(async (req, res) => {
  const result = await partnerMoneyService.deletePartnerTransfer(req.user.id, req.params.id);
  res.json({
    success: true,
    message: 'Transfer deleted',
    data: result,
  });
});

export const cancelTransfer = asyncHandler(async (req, res) => {
  const transfer = await partnerMoneyService.cancelPartnerTransfer(
    req.user.id,
    req.params.id,
    req.body.reason
  );
  res.json({
    success: true,
    message: 'Transfer cancelled',
    data: { transfer },
  });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await partnerMoneyService.getPartnerMoneyDashboard(req.user.id, {
    ...req.query,
    timezone: req.user.timezone || 'Asia/Kolkata',
  });
  res.json({ success: true, data });
});

export const getMonthlyReport = asyncHandler(async (req, res) => {
  const report = await partnerMoneyService.getMonthlyReport(req.user.id, {
    ...req.query,
    timezone: req.user.timezone || 'Asia/Kolkata',
  });
  res.json({ success: true, data: report });
});

export const getYearlyReport = asyncHandler(async (req, res) => {
  const report = await partnerMoneyService.getYearlyReport(req.user.id, {
    ...req.query,
    timezone: req.user.timezone || 'Asia/Kolkata',
  });
  res.json({ success: true, data: report });
});

export const getOutstanding = asyncHandler(async (req, res) => {
  const data = await partnerMoneyService.getOutstandingBalances(req.user.id);
  res.json({ success: true, data });
});

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await partnerMoneyService.getPartnerMoneySummary(req.user.id);
  res.json({ success: true, data: { summary } });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const data = await partnerMoneyService.listPartnerNotifications(req.user.id, req.query);
  res.json({ success: true, data });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await partnerMoneyService.markNotificationsRead(
    req.user.id,
    req.params.notificationId
  );
  res.json({ success: true, data: { notification } });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await partnerMoneyService.markNotificationsRead(req.user.id);
  res.json({ success: true, data: result });
});
