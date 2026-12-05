import mongoose from 'mongoose';
import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid ID format' });

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), { message: 'Invalid date format' });

export const createIncomeSchema = {
  body: z
    .object({
      title: z.string().trim().min(1, 'Title is required').max(120),
      amountPaise: z.number().int('Amount must be integer paise').min(1).max(100_000_000_00),
      categoryId: objectIdSchema,
      incomeDate: dateInputSchema.optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).default('bank_transfer'),
      notes: z.string().trim().max(500).optional().default(''),
    })
    .strict(),
};

export const updateIncomeSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      title: z.string().trim().min(1, 'Title is required').max(120).optional(),
      amountPaise: z.number().int('Amount must be integer paise').min(1).max(100_000_000_00).optional(),
      categoryId: objectIdSchema.optional(),
      incomeDate: dateInputSchema.optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).optional(),
      notes: z.string().trim().max(500).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const incomeIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const upsertMonthlyBudgetSchema = {
  body: z
    .object({
      limitPaise: z.number().int('Budget must be integer paise').min(1).max(100_000_000_00),
      name: z.string().trim().min(1).max(80).optional().default('Monthly Overall Budget'),
      alertThresholdPercent: z.number().int().min(1).max(100).optional().default(80),
    })
    .strict(),
};
