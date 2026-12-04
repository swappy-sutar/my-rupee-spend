import { Router } from 'express';
import * as intimacyController from '../controllers/intimacyController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { intimacyRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import {
  createIntimacyRecordSchema,
  intimacyCalendarSchema,
  intimacyRecordIdParamSchema,
  intimacyStatisticsSchema,
  listIntimacyRecordsSchema,
  submitPartnerReviewSchema,
  toggleIntimacySharingSchema,
  updateIntimacyConsentSchema,
  updateIntimacyRecordSchema,
} from '../validators/intimacyValidator.js';

const router = Router();

router.use(authenticate, intimacyRateLimiter);

router.post('/records', validate(createIntimacyRecordSchema), intimacyController.createRecord);
router.get('/records', validate(listIntimacyRecordsSchema), intimacyController.listRecords);
router.delete('/records', intimacyController.deleteAllPersonalRecords);
router.get('/records/:id', validate(intimacyRecordIdParamSchema), intimacyController.getRecordById);
router.patch('/records/:id', validate(updateIntimacyRecordSchema), intimacyController.updateRecord);
router.delete('/records/:id', validate(intimacyRecordIdParamSchema), intimacyController.deleteRecord);
router.patch(
  '/records/:id/sharing',
  validate(toggleIntimacySharingSchema),
  intimacyController.toggleSharing
);
router.patch(
  '/records/:id/review',
  validate(submitPartnerReviewSchema),
  intimacyController.submitPartnerReview
);

router.get('/calendar', validate(intimacyCalendarSchema), intimacyController.getCalendar);
router.get('/statistics', validate(intimacyStatisticsSchema), intimacyController.getStatistics);

router.get('/privacy', intimacyController.getPrivacySettings);
router.patch(
  '/privacy/consent',
  validate(updateIntimacyConsentSchema),
  intimacyController.updateConsent
);
router.delete('/privacy/shared-records', intimacyController.purgeSharedRecords);

export default router;
