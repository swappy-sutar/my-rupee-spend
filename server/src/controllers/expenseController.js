import {
  createExpense as createExpenseService,
  deleteExpense as deleteExpenseService,
  getExpenseById as getExpenseByIdService,
  listExpenses as listExpensesService,
  updateExpense as updateExpenseService,
} from '../services/expenseService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createExpense = asyncHandler(async (req, res) => {
  const expense = await createExpenseService(req.user.id, req.body);

  return sendCreated(res, {
    message: 'Expense created successfully',
    data: expense,
  });
});

export const getExpenses = asyncHandler(async (req, res) => {
  const { items, meta } = await listExpensesService(
    req.user.id,
    req.query,
    req.user.timezone
  );

  return sendSuccess(res, {
    message: 'Expenses fetched successfully',
    data: items,
    meta,
  });
});

export const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await getExpenseByIdService(req.user.id, req.params.id);

  return sendSuccess(res, {
    message: 'Expense fetched successfully',
    data: expense,
  });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await updateExpenseService(req.user.id, req.params.id, req.body);

  return sendSuccess(res, {
    message: 'Expense updated successfully',
    data: expense,
  });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const result = await deleteExpenseService(req.user.id, req.params.id);

  return sendSuccess(res, {
    message: 'Expense deleted successfully',
    data: result,
  });
});
