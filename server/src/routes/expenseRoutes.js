import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  createExpenseSchema,
  expenseIdParamSchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
} from '../validators/expenseValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listExpensesQuerySchema), getExpenses);
router.post('/', validate(createExpenseSchema), createExpense);
router.get('/:id', validate(expenseIdParamSchema), getExpenseById);
router.patch('/:id', validate(updateExpenseSchema), updateExpense);
router.delete('/:id', validate(expenseIdParamSchema), deleteExpense);

export default router;
