import { Router } from 'express';
import { getDashboard } from '../controllers/analyticsController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import { dashboardQuerySchema } from '../validators/analyticsValidator.js';

const router = Router();

router.use(authenticate);
router.get('/dashboard', validate(dashboardQuerySchema), getDashboard);

export default router;
