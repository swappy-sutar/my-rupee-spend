import { Router } from 'express';
import * as menstrualController from '../controllers/menstrualController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { menstrualRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import {
  calendarQuerySchema,
  createPeriodSchema,
  listPeriodsSchema,
  listSymptomsSchema,
  menstrualIdParamSchema,
  updatePeriodSchema,
  updateSymptomSchema,
  upsertSymptomSchema,
} from '../validators/menstrualValidator.js';

const router = Router();

router.use(authenticate, menstrualRateLimiter);

router.get('/dashboard', menstrualController.getDashboard);
router.get('/calendar', validate(calendarQuerySchema), menstrualController.getCalendar);
router.get('/insights', menstrualController.getInsights);

router.get('/periods', validate(listPeriodsSchema), menstrualController.listPeriods);
router.post('/periods', validate(createPeriodSchema), menstrualController.createPeriod);
router.get('/periods/:id', validate(menstrualIdParamSchema), menstrualController.getPeriodById);
router.patch('/periods/:id', validate(updatePeriodSchema), menstrualController.updatePeriod);
router.delete('/periods/:id', validate(menstrualIdParamSchema), menstrualController.deletePeriod);

router.get('/symptoms', validate(listSymptomsSchema), menstrualController.listSymptoms);
router.post('/symptoms', validate(upsertSymptomSchema), menstrualController.upsertSymptom);
router.patch('/symptoms/:id', validate(updateSymptomSchema), menstrualController.updateSymptom);
router.delete('/symptoms/:id', validate(menstrualIdParamSchema), menstrualController.deleteSymptom);

export default router;
