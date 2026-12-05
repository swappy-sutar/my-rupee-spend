import { Router } from 'express';
import {
  createIncome,
  deleteIncome,
  getIncomes,
  updateIncome,
} from '../controllers/incomeController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  createIncomeSchema,
  incomeIdParamSchema,
  updateIncomeSchema,
} from '../validators/incomeValidator.js';

const router = Router();

router.use(authenticate);
router.get('/', getIncomes);
router.post('/', validate(createIncomeSchema), createIncome);
router.patch('/:id', validate(updateIncomeSchema), updateIncome);
router.delete('/:id', validate(incomeIdParamSchema), deleteIncome);

export default router;
