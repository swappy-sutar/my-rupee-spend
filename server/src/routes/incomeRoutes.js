import { Router } from 'express';
import { createIncome, getIncomes } from '../controllers/incomeController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import { createIncomeSchema } from '../validators/incomeValidator.js';

const router = Router();

router.use(authenticate);
router.get('/', getIncomes);
router.post('/', validate(createIncomeSchema), createIncome);

export default router;
