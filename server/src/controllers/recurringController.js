import * as recurringService from '../services/recurringService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getRecurringExpenses = asyncHandler(async (req, res) => {
  const items = await recurringService.listRecurringExpenses(req.user.id);
  return sendSuccess(res, {
    message: 'Recurring expenses fetched successfully',
    data: items,
  });
});

export const createRecurringExpense = asyncHandler(async (req, res) => {
  const item = await recurringService.createRecurringExpense(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Recurring expense created successfully',
    data: item,
  });
});

export const updateRecurringExpense = asyncHandler(async (req, res) => {
  const item = await recurringService.updateRecurringExpense(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Recurring expense updated successfully',
    data: item,
  });
});

export const deleteRecurringExpense = asyncHandler(async (req, res) => {
  const result = await recurringService.deleteRecurringExpense(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Recurring expense deleted successfully',
    data: result,
  });
});

export const processRecurringExpenses = asyncHandler(async (req, res) => {
  const result = await recurringService.runUserRecurringExpenses(req.user.id);
  return sendSuccess(res, {
    message: 'Due recurring expenses processed',
    data: result,
  });
});
