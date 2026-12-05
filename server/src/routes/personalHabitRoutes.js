import { Router } from 'express';
import * as personalHabitController from '../controllers/personalHabitController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { personalHabitRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import {
  createPersonalHabitSchema,
  listPersonalHabitsSchema,
  personalHabitIdParamSchema,
  personalHabitStatsSchema,
  updatePersonalHabitSchema,
} from '../validators/personalHabitValidator.js';

const router = Router();

router.use(authenticate, personalHabitRateLimiter);

router.post(
  '/records',
  validate(createPersonalHabitSchema),
  personalHabitController.createRecord
);
router.get(
  '/records',
  validate(listPersonalHabitsSchema),
  personalHabitController.listRecords
);
router.patch(
  '/records/:id',
  validate(updatePersonalHabitSchema),
  personalHabitController.updateRecord
);
router.delete(
  '/records/:id',
  validate(personalHabitIdParamSchema),
  personalHabitController.deleteRecord
);
router.get(
  '/statistics',
  validate(personalHabitStatsSchema),
  personalHabitController.getStatistics
);

export default router;
