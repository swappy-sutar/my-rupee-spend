import {
  createCategory as createCategoryService,
  deleteCategory as deleteCategoryService,
  getCategorySpending as getCategorySpendingService,
  listCategories as listCategoriesService,
  updateCategory as updateCategoryService,
} from '../services/categoryService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await listCategoriesService(req.user.id, {
    type: req.query.type,
    includeArchived: req.query.includeArchived === 'true',
  });

  return sendSuccess(res, {
    message: 'Categories fetched successfully',
    data: categories,
  });
});

export const getCategorySpending = asyncHandler(async (req, res) => {
  const spending = await getCategorySpendingService(
    req.user.id,
    {
      type: req.query.type,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    },
    req.user.timezone
  );

  return sendSuccess(res, {
    message: 'Category spending summary fetched successfully',
    data: spending,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await createCategoryService(req.user.id, req.body);

  return sendCreated(res, {
    message: 'Category created successfully',
    data: category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await updateCategoryService(req.user.id, req.params.id, req.body);

  return sendSuccess(res, {
    message: 'Category updated successfully',
    data: category,
  });
});

export const removeCategory = asyncHandler(async (req, res) => {
  const result = await deleteCategoryService(req.user.id, req.params.id, {
    reassignToCategoryId: req.query.reassignToCategoryId,
  });

  return sendSuccess(res, {
    message: 'Category deleted successfully',
    data: result,
  });
});
