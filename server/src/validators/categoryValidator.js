import mongoose from 'mongoose';
import { z } from 'zod';
import { CATEGORY_ICONS } from '../constants/expenseConstants.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid resource ID' });

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Invalid date format',
  });

const iconSchema = z
  .string()
  .trim()
  .refine((val) => CATEGORY_ICONS.includes(val), {
    message: 'Unsupported category icon',
  });

const colorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex value');

export const createCategorySchema = {
  body: z
    .object({
      name: z.string().trim().min(1, 'Category name is required').max(40),
      type: z.enum(['income', 'expense', 'both']).default('expense'),
      icon: iconSchema.default('tag'),
      color: colorSchema.default('#6366F1'),
    })
    .strict(),
};

export const updateCategorySchema = {
  params: z.object({ id: objectIdSchema }).strict(),
  body: z
    .object({
      name: z.string().trim().min(1, 'Category name is required').max(40).optional(),
      type: z.enum(['income', 'expense', 'both']).optional(),
      icon: iconSchema.optional(),
      color: colorSchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const deleteCategorySchema = {
  params: z.object({ id: objectIdSchema }).strict(),
  query: z
    .object({
      reassignToCategoryId: objectIdSchema.optional(),
    })
    .strict(),
};

export const categoryListQuerySchema = {
  query: z
    .object({
      type: z.enum(['income', 'expense', 'both']).optional(),
      includeArchived: z.enum(['true', 'false']).optional(),
    })
    .strict(),
};

export const categorySpendingQuerySchema = {
  query: z
    .object({
      type: z.enum(['income', 'expense', 'both']).optional(),
      startDate: dateInputSchema.optional(),
      endDate: dateInputSchema.optional(),
    })
    .strict(),
};

export const categoryIdParamSchema = {
  params: z.object({ id: objectIdSchema }).strict(),
};
