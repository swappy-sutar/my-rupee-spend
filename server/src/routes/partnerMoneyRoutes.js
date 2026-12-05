import { Router } from 'express';
import * as partnerMoneyController from '../controllers/partnerMoneyController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { partnerMoneyRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import {
  cancelTransferSchema,
  connectPartnerSchema,
  createRepaymentSchema,
  createTransferSchema,
  listTransfersQuerySchema,
  monthlyReportQuerySchema,
  notificationIdParamSchema,
  transferIdParamSchema,
  updateTransferSchema,
  yearlyReportQuerySchema,
} from '../validators/partnerMoneyValidator.js';

const router = Router();

router.use(authenticate, partnerMoneyRateLimiter);

router.get('/partners', partnerMoneyController.listPartners);
router.post('/partners/connect', validate(connectPartnerSchema), partnerMoneyController.connectPartner);

router.get('/dashboard', validate(listTransfersQuerySchema), partnerMoneyController.getDashboard);
router.get('/summary', partnerMoneyController.getSummary);
router.get('/outstanding', partnerMoneyController.getOutstanding);
router.get('/reports/monthly', validate(monthlyReportQuerySchema), partnerMoneyController.getMonthlyReport);
router.get('/reports/yearly', validate(yearlyReportQuerySchema), partnerMoneyController.getYearlyReport);

router.get('/notifications', partnerMoneyController.listNotifications);
router.patch('/notifications/read-all', partnerMoneyController.markAllNotificationsRead);
router.patch(
  '/notifications/:notificationId/read',
  validate(notificationIdParamSchema),
  partnerMoneyController.markNotificationRead
);

router.get('/transfers', validate(listTransfersQuerySchema), partnerMoneyController.listTransfers);
router.post('/transfers', validate(createTransferSchema), partnerMoneyController.createTransfer);
router.get('/transfers/:id', validate(transferIdParamSchema), partnerMoneyController.getTransferDetail);
router.patch('/transfers/:id', validate(updateTransferSchema), partnerMoneyController.updateTransfer);
router.delete('/transfers/:id', validate(transferIdParamSchema), partnerMoneyController.deleteTransfer);
router.post(
  '/transfers/:id/cancel',
  validate(cancelTransferSchema),
  partnerMoneyController.cancelTransfer
);
router.get(
  '/transfers/:id/repayments',
  validate(transferIdParamSchema),
  partnerMoneyController.listRepayments
);
router.post(
  '/transfers/:id/repayments',
  validate(createRepaymentSchema),
  partnerMoneyController.createRepayment
);

export default router;
