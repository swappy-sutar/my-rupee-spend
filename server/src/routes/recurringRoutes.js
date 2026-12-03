import { Router } from 'express';
import {
  createRecurringExpense,
  deleteRecurringExpense,
  getRecurringExpenses,
  processRecurringExpenses,
  updateRecurringExpense,
} from '../controllers/recurringController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  createRecurringSchema,
  recurringIdParamSchema,
  updateRecurringSchema,
} from '../validators/budgetRecurringValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', getRecurringExpenses);
router.post('/', validate(createRecurringSchema), createRecurringExpense);
router.post('/process', processRecurringExpenses);
router.patch('/:id', validate(updateRecurringSchema), updateRecurringExpense);
router.delete('/:id', validate(recurringIdParamSchema), deleteRecurringExpense);

export default router;
