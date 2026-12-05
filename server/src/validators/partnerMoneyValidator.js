import mongoose from 'mongoose';
import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';
import { REPAYMENT_STATUSES, TRANSFER_TYPES } from '../models/PartnerTransfer.js';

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
  .refine((val) => !Number.isNaN(new Date(val).getTime()), { message: 'Invalid date format' });

export const transferIdParamSchema = {
  params: z.object({ id: objectIdSchema }).strict(),
};

export const notificationIdParamSchema = {
  params: z.object({ notificationId: objectIdSchema }).strict(),
};

export const connectPartnerSchema = {
  body: z
    .object({
      email: z.string().trim().toLowerCase().email('Valid partner email is required'),
    })
    .strict(),
};

export const createTransferSchema = {
  body: z
    .object({
      receiverId: objectIdSchema,
      amountPaise: z
        .number()
        .int('Amount must be integer paise')
        .min(1, 'Amount must be greater than 0')
        .max(1_000_000_000),
      transferType: z.enum(TRANSFER_TYPES).default('LOAN'),
      purpose: z.string().trim().min(1, 'Purpose is required').max(160),
      paymentMethod: z.enum(PAYMENT_METHODS).default('upi'),
      transactionReference: z.string().trim().max(120).optional().default(''),
      description: z.string().trim().max(400).optional().default(''),
      notes: z.string().trim().max(1000).optional().default(''),
      transferDate: dateInputSchema.optional(),
      expectedRepaymentDate: dateInputSchema.nullable().optional(),
      linkedExpenseId: objectIdSchema.nullable().optional(),
      idempotencyKey: z.string().trim().min(4).max(120).optional(),
    })
    .strict(),
};

export const updateTransferSchema = {
  params: transferIdParamSchema.params,
  body: z
    .object({
      amountPaise: z
        .number()
        .int('Amount must be integer paise')
        .min(1, 'Amount must be greater than 0')
        .max(1_000_000_000)
        .optional(),
      transferType: z.enum(TRANSFER_TYPES).optional(),
      purpose: z.string().trim().min(1, 'Purpose is required').max(160).optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).optional(),
      transactionReference: z.string().trim().max(120).optional(),
      description: z.string().trim().max(400).optional(),
      notes: z.string().trim().max(1000).optional(),
      transferDate: dateInputSchema.optional(),
      expectedRepaymentDate: dateInputSchema.nullable().optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const createRepaymentSchema = {
  params: transferIdParamSchema.params,
  body: z
    .object({
      amountPaise: z
        .number()
        .int('Repayment amount must be integer paise')
        .min(1, 'Repayment amount must be greater than 0')
        .max(1_000_000_000),
      paymentMethod: z.enum(PAYMENT_METHODS).default('upi'),
      transactionReference: z.string().trim().max(120).optional().default(''),
      repaymentDate: dateInputSchema.optional(),
      notes: z.string().trim().max(500).optional().default(''),
      idempotencyKey: z.string().trim().min(4).max(120).optional(),
    })
    .strict(),
};

export const cancelTransferSchema = {
  params: transferIdParamSchema.params,
  body: z
    .object({
      reason: z.string().trim().max(300).optional().default(''),
    })
    .strict(),
};

export const listTransfersQuerySchema = {
  query: z
    .object({
      direction: z.enum(['all', 'sent', 'received']).optional().default('all'),
      status: z.enum(REPAYMENT_STATUSES).optional(),
      transferType: z.enum(TRANSFER_TYPES).optional(),
      partnerId: objectIdSchema.optional(),
      search: z.string().trim().max(120).optional(),
      startDate: calendarDateSchema.optional(),
      endDate: calendarDateSchema.optional(),
      page: z.coerce.number().int().min(1).optional().default(1),
      limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    })
    .strict()
    .refine(
      (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
      {
        message: 'startDate cannot be after endDate',
        path: ['startDate'],
      }
    ),
};

export const monthlyReportQuerySchema = {
  query: z
    .object({
      year: z.coerce.number().int().min(2000).max(2100).optional(),
      month: z.coerce.number().int().min(1).max(12).optional(),
      preset: z.enum(['current_month', 'previous_month']).optional(),
      startDate: calendarDateSchema.optional(),
      endDate: calendarDateSchema.optional(),
    })
    .strict()
    .refine(
      (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
      {
        message: 'startDate cannot be after endDate',
        path: ['startDate'],
      }
    ),
};

export const yearlyReportQuerySchema = {
  query: z
    .object({
      year: z.coerce.number().int().min(2000).max(2100).optional(),
    })
    .strict(),
};
