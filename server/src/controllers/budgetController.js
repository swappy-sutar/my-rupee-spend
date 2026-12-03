import {
  createBudget as createBudgetService,
  deleteBudget as deleteBudgetService,
  getMonthlyOverallBudget,
  listBudgetsWithProgress,
  updateBudget as updateBudgetService,
  upsertMonthlyOverallBudget,
} from '../services/budgetService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getBudgets = asyncHandler(async (req, res) => {
  const data = await listBudgetsWithProgress(req.user.id, req.user.timezone);
  return sendSuccess(res, {
    message: 'Budgets fetched successfully',
    data,
  });
});

export const createBudget = asyncHandler(async (req, res) => {
  const budget = await createBudgetService(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Budget created successfully',
    data: budget,
  });
});

export const updateBudget = asyncHandler(async (req, res) => {
  const budget = await updateBudgetService(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Budget updated successfully',
    data: budget,
  });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const result = await deleteBudgetService(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Budget deleted successfully',
    data: result,
  });
});

export const getMonthlyBudget = asyncHandler(async (req, res) => {
  const budget = await getMonthlyOverallBudget(req.user.id);
  return sendSuccess(res, {
    message: 'Monthly budget fetched successfully',
    data: budget,
  });
});

export const upsertMonthlyBudget = asyncHandler(async (req, res) => {
  const budget = await upsertMonthlyOverallBudget(req.user.id, req.body);
  return sendSuccess(res, {
    message: 'Monthly budget saved successfully',
    data: budget,
  });
});
