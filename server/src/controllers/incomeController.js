import {
  createIncome as createIncomeService,
  deleteIncome as deleteIncomeService,
  listIncomes as listIncomesService,
  updateIncome as updateIncomeService,
} from '../services/incomeService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createIncome = asyncHandler(async (req, res) => {
  const income = await createIncomeService(req.user.id, req.body);

  return sendCreated(res, {
    message: 'Income recorded successfully',
    data: income,
  });
});

export const getIncomes = asyncHandler(async (req, res) => {
  const incomes = await listIncomesService(req.user.id);

  return sendSuccess(res, {
    message: 'Incomes fetched successfully',
    data: incomes,
  });
});

export const updateIncome = asyncHandler(async (req, res) => {
  const income = await updateIncomeService(req.user.id, req.params.id, req.body);

  return sendSuccess(res, {
    message: 'Income updated successfully',
    data: income,
  });
});

export const deleteIncome = asyncHandler(async (req, res) => {
  const income = await deleteIncomeService(req.user.id, req.params.id);

  return sendSuccess(res, {
    message: 'Income deleted successfully',
    data: income,
  });
});
