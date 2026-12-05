import mongoose from 'mongoose';
import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid ID format' });

const dateOnlyRegex = /^(\d{4})-(\d{2})-(\d{2})$/;

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => {
    const m = dateOnlyRegex.exec(val);
    if (m) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      const dt = new Date(Date.UTC(y, mo - 1, d));
      return (
        dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === mo - 1 &&
        dt.getUTCDate() === d
      );
    }
    return !Number.isNaN(new Date(val).getTime());
  }, { message: 'Invalid date format' });

export const sharedTripIdParamSchema = {
  params: z.object({ tripId: objectIdSchema }).strict(),
};

export const sharedExpenseParamSchema = {
  params: z
    .object({
      tripId: objectIdSchema,
      expenseId: objectIdSchema,
    })
    .strict(),
};

export const joinTokenParamSchema = {
  params: z.object({ inviteToken: z.string().trim().min(16).max(128) }).strict(),
};

export const createSharedTripSchema = {
  body: z
    .object({
      title: z.string().trim().min(1, 'Destination is required').max(120),
      destination: z.string().trim().min(1, 'Description is required').max(120),
      description: z.string().trim().max(1000).optional().default(''),
      startDate: dateInputSchema,
      endDate: dateInputSchema,
      budgetPaise: z.number().int().min(0).max(100_000_000_00).optional().default(0),
      partnerEmail: z.string().trim().toLowerCase().email().optional(),
    })
    .strict()
    .refine((d) => new Date(d.endDate) >= new Date(d.startDate), {
      message: 'End date cannot be before start date',
      path: ['endDate'],
    }),
};

export const updateSharedTripSchema = {
  params: sharedTripIdParamSchema.params,
  body: z
    .object({
      title: z.string().trim().min(1, 'Destination is required').max(120).optional(),
      destination: z.string().trim().min(1, 'Description is required').max(120).optional(),
      description: z.string().trim().max(1000).optional(),
      startDate: dateInputSchema.optional(),
      endDate: dateInputSchema.optional(),
      budgetPaise: z.number().int().min(0).max(100_000_000_00).optional(),
      status: z.enum(['active', 'settled', 'archived']).optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const invitePartnerSchema = {
  params: sharedTripIdParamSchema.params,
  body: z
    .object({
      email: z.string().trim().toLowerCase().email().optional(),
      generateLink: z.boolean().optional().default(false),
    })
    .strict()
    .refine((d) => Boolean(d.email) || d.generateLink === true, {
      message: 'Provide a partner email or set generateLink to true',
    }),
};

export const respondInvitationSchema = {
  params: sharedTripIdParamSchema.params,
  body: z
    .object({
      action: z.enum(['accept', 'reject']),
    })
    .strict(),
};

const contributionInputSchema = z.object({
  userId: objectIdSchema,
  amountPaise: z.number().int().min(0),
});

const splitInputSchema = z.object({
  userId: objectIdSchema,
  percentage: z.number().min(0).max(100).optional(),
  shareBasisPoints: z.number().int().min(0).max(10000).optional(),
  amountPaise: z.number().int().min(0).optional(),
});

export const createSharedExpenseSchema = {
  params: sharedTripIdParamSchema.params,
  body: z
    .object({
      title: z.string().trim().min(1).max(120),
      categoryName: z.string().trim().min(1).max(40).optional().default('Travel'),
      description: z.string().trim().max(300).optional().default(''),
      totalAmountPaise: z.number().int('Amount must be integer paise').min(1).max(100_000_000_00),
      paymentMethod: z.enum(PAYMENT_METHODS).default('upi'),
      expenseDate: dateInputSchema.optional(),
      paidBy: objectIdSchema.optional(),
      contributions: z.array(contributionInputSchema).max(50).optional(),
      splitType: z.enum(['equal', 'percentage', 'fixed']).default('equal'),
      splits: z.array(splitInputSchema).max(50).optional().default([]),
      isRefund: z.boolean().optional().default(false),
    })
    .strict(),
};

export const updateSharedExpenseSchema = {
  params: sharedExpenseParamSchema.params,
  body: z
    .object({
      title: z.string().trim().min(1).max(120).optional(),
      categoryName: z.string().trim().min(1).max(40).optional(),
      description: z.string().trim().max(300).optional(),
      totalAmountPaise: z.number().int().min(1).max(100_000_000_00).optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).optional(),
      expenseDate: dateInputSchema.optional(),
      paidBy: objectIdSchema.optional(),
      contributions: z.array(contributionInputSchema).max(50).optional(),
      splitType: z.enum(['equal', 'percentage', 'fixed']).optional(),
      splits: z.array(splitInputSchema).max(50).optional(),
      isRefund: z.boolean().optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const createSettlementSchema = {
  params: sharedTripIdParamSchema.params,
  body: z
    .object({
      fromUserId: objectIdSchema,
      toUserId: objectIdSchema,
      amountPaise: z.number().int('Settlement amount must be integer paise').min(1).max(100_000_000_00),
      method: z.enum(['upi', 'cash', 'bank_transfer', 'other']).default('upi'),
      settledAt: dateInputSchema.optional(),
      note: z.string().trim().max(300).optional().default(''),
      idempotencyKey: z.string().trim().min(8).max(100).optional(),
    })
    .strict()
    .refine((d) => d.fromUserId !== d.toUserId, {
      message: 'fromUserId and toUserId must be different users',
      path: ['toUserId'],
    }),
};

export const createInvitationCodeSchema = {
  params: sharedTripIdParamSchema.params,
  body: z
    .object({
      codeLength: z.number().int().min(4).max(6).optional().default(6),
      expiresInMinutes: z.number().int().min(1).max(60).optional().default(10),
    })
    .strict(),
};

export const revokeInvitationParamSchema = {
  params: z
    .object({
      tripId: objectIdSchema,
      invitationId: objectIdSchema,
    })
    .strict(),
};

export const joinByCodeSchema = {
  body: z
    .object({
      code: z
        .string()
        .trim()
        .regex(/^\d{4,6}$/, 'Invitation code must be 4 to 6 numeric digits'),
    })
    .strict(),
};
