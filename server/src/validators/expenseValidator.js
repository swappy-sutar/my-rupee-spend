import mongoose from 'mongoose';
import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid ID format' });

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(ymd) {
  if (!dateOnlyRegex.test(ymd)) return false;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const calendarDateSchema = z
  .string()
  .trim()
  .regex(dateOnlyRegex, 'Date must be YYYY-MM-DD')
  .refine(isValidCalendarDate, 'Invalid calendar date');

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Invalid date format',
  });

const expenseFields = {
  title: z.string().trim().min(1, 'Title is required').max(120, 'Title max length is 120'),
  amountPaise: z
    .number({ invalid_type_error: 'Amount must be a number in paise' })
    .int('Amount must be an integer in paise')
    .min(1, 'Amount must be at least 1 paisa')
    .max(100_000_000_00, 'Amount exceeds maximum limit'),
  categoryId: objectIdSchema,
  description: z.string().trim().max(300, 'Description max length is 300').optional().default(''),
  expenseDate: dateInputSchema.optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).default('upi'),
  notes: z.string().trim().max(1000, 'Notes max length is 1000').optional().default(''),
  tripId: objectIdSchema.nullable().optional(),
  sharedTripId: objectIdSchema.nullable().optional(),
};

export const expenseIdParamSchema = {
  params: z
    .object({
      id: objectIdSchema,
    })
    .strict(),
};

export const createExpenseSchema = {
  body: z
    .object(expenseFields)
    .strict()
    .refine((data) => !(data.tripId && data.sharedTripId), {
      message: 'Provide either tripId or sharedTripId, not both',
      path: ['sharedTripId'],
    }),
};

export const updateExpenseSchema = {
  params: expenseIdParamSchema.params,
  body: z
    .object({
      title: expenseFields.title.optional(),
      amountPaise: expenseFields.amountPaise.optional(),
      categoryId: expenseFields.categoryId.optional(),
      description: z.string().trim().max(300).optional(),
      expenseDate: dateInputSchema.optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).optional(),
      notes: z.string().trim().max(1000).optional(),
      tripId: objectIdSchema.nullable().optional(),
      sharedTripId: objectIdSchema.nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    })
    .refine((data) => !(data.tripId && data.sharedTripId), {
      message: 'Provide either tripId or sharedTripId, not both',
      path: ['sharedTripId'],
    }),
};

export const listExpensesQuerySchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
      categoryId: objectIdSchema.optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).optional(),
      tripId: objectIdSchema.optional(),
      sharedTripId: objectIdSchema.optional(),
      startDate: calendarDateSchema.optional(),
      endDate: calendarDateSchema.optional(),
      minAmountPaise: z.coerce.number().int().min(0).optional(),
      maxAmountPaise: z.coerce.number().int().min(0).optional(),
      sortBy: z.enum(['expenseDate', 'amountPaise', 'createdAt']).default('expenseDate'),
      sortOrder: z.enum(['asc', 'desc']).default('desc'),
    })
    .strict()
    .refine(
      (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
      {
        message: 'startDate cannot be after endDate',
        path: ['startDate'],
      }
    )
    .refine(
      (q) =>
        q.minAmountPaise === undefined ||
        q.maxAmountPaise === undefined ||
        q.minAmountPaise <= q.maxAmountPaise,
      {
        message: 'minAmountPaise cannot exceed maxAmountPaise',
        path: ['minAmountPaise'],
      }
    ),
};
