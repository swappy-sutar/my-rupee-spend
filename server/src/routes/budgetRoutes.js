import { Router } from 'express';
import {
  createBudget,
  deleteBudget,
  getBudgets,
  getMonthlyBudget,
  updateBudget,
  upsertMonthlyBudget,
} from '../controllers/budgetController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  budgetIdParamSchema,
  createBudgetSchema,
  updateBudgetSchema,
} from '../validators/budgetRecurringValidator.js';
import { upsertMonthlyBudgetSchema } from '../validators/incomeValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', getBudgets);
router.post('/', validate(createBudgetSchema), createBudget);
router.get('/monthly', getMonthlyBudget);
router.put('/monthly', validate(upsertMonthlyBudgetSchema), upsertMonthlyBudget);
router.patch('/:id', validate(updateBudgetSchema), updateBudget);
router.delete('/:id', validate(budgetIdParamSchema), deleteBudget);

export default router;
