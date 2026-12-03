import { createIncome as createIncomeService, listIncomes as listIncomesService } from '../services/incomeService.js';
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
