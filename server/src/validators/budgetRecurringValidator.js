import mongoose from 'mongoose';
import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';
import { RECURRING_FREQUENCIES } from '../models/RecurringExpense.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid ID format' });

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), { message: 'Invalid date format' });

export const budgetIdParamSchema = {
  params: z.object({ id: objectIdSchema }).strict(),
};

export const createBudgetSchema = {
  body: z
    .object({
      name: z.string().trim().min(1).max(80).optional(),
      categoryId: objectIdSchema.nullable().optional().default(null),
      period: z.enum(['weekly', 'monthly', 'yearly']).default('monthly'),
      limitPaise: z.number().int('Budget limit must be integer paise').min(1).max(100_000_000_00),
      alertThresholdPercent: z.number().int().min(1).max(100).optional().default(80),
    })
    .strict(),
};

export const updateBudgetSchema = {
  params: budgetIdParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(1).max(80).optional(),
      period: z.enum(['weekly', 'monthly', 'yearly']).optional(),
      limitPaise: z.number().int().min(1).max(100_000_000_00).optional(),
      alertThresholdPercent: z.number().int().min(1).max(100).optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const recurringIdParamSchema = {
  params: z.object({ id: objectIdSchema }).strict(),
};

export const createRecurringSchema = {
  body: z
    .object({
      title: z.string().trim().min(1, 'Title is required').max(120),
      amountPaise: z.number().int('Amount must be integer paise').min(1).max(100_000_000_00),
      categoryId: objectIdSchema,
      paymentMethod: z.enum(PAYMENT_METHODS).default('upi'),
      description: z.string().trim().max(300).optional().default(''),
      notes: z.string().trim().max(500).optional().default(''),
      frequency: z.enum(RECURRING_FREQUENCIES).default('monthly'),
      startDate: dateInputSchema,
      endDate: dateInputSchema.nullable().optional(),
    })
    .strict()
    .refine((d) => !d.endDate || new Date(d.endDate) >= new Date(d.startDate), {
      message: 'End date cannot be before start date',
      path: ['endDate'],
    }),
};

export const updateRecurringSchema = {
  params: recurringIdParamSchema.params,
  body: z
    .object({
      title: z.string().trim().min(1).max(120).optional(),
      amountPaise: z.number().int().min(1).max(100_000_000_00).optional(),
      categoryId: objectIdSchema.optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).optional(),
      description: z.string().trim().max(300).optional(),
      notes: z.string().trim().max(500).optional(),
      frequency: z.enum(RECURRING_FREQUENCIES).optional(),
      endDate: dateInputSchema.nullable().optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};
