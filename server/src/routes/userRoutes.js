import { Router } from 'express';
import { changePassword, getMe, updateMe } from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/authValidator.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMe);
router.patch('/me', validate(updateProfileSchema), updateMe);
router.patch('/me/password', authRateLimiter, validate(changePasswordSchema), changePassword);

export default router;
