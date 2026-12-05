import mongoose from 'mongoose';
import { z } from 'zod';
import {
  DAILY_FLOW_OPTIONS,
  MENSTRUAL_FLOW_OPTIONS,
  MOOD_OPTIONS,
  PHYSICAL_SYMPTOMS,
} from '../constants/menstrualConstants.js';
import { normalizeDateInputToYmd } from '../utils/menstrualDate.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid ID format' });

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => normalizeDateInputToYmd(val) !== null, {
    message: 'Invalid date format (expected YYYY-MM-DD)',
  });

export const menstrualIdParamSchema = {
  params: z.object({ id: objectIdSchema }).strict(),
};

export const createPeriodSchema = {
  body: z
    .object({
      startDate: dateInputSchema,
      endDate: dateInputSchema.nullable().optional(),
      flow: z.enum(MENSTRUAL_FLOW_OPTIONS).nullable().optional(),
      notes: z.string().trim().max(2000).nullable().optional(),
    })
    .strict()
    .refine(
      (data) => {
        if (!data.endDate) return true;
        const startYmd = normalizeDateInputToYmd(data.startDate);
        const endYmd = normalizeDateInputToYmd(data.endDate);
        return Boolean(startYmd && endYmd && endYmd >= startYmd);
      },
      {
        message: 'Period end date cannot be earlier than start date',
        path: ['endDate'],
      }
    ),
};

export const updatePeriodSchema = {
  params: menstrualIdParamSchema.params,
  body: z
    .object({
      startDate: dateInputSchema.optional(),
      endDate: dateInputSchema.nullable().optional(),
      flow: z.enum(MENSTRUAL_FLOW_OPTIONS).nullable().optional(),
      notes: z.string().trim().max(2000).nullable().optional(),
    })
    .strict()
    .refine(
      (data) => {
        if (!data.startDate || !data.endDate) return true;
        const startYmd = normalizeDateInputToYmd(data.startDate);
        const endYmd = normalizeDateInputToYmd(data.endDate);
        return Boolean(startYmd && endYmd && endYmd >= startYmd);
      },
      {
        message: 'Period end date cannot be earlier than start date',
        path: ['endDate'],
      }
    ),
};

export const listPeriodsSchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).optional().default(1),
      limit: z.coerce.number().int().min(1).max(100).optional().default(20),
      search: z.string().trim().max(40).optional(),
      month: z.coerce.number().int().min(1).max(12).optional(),
      year: z.coerce.number().int().min(2000).max(2100).optional(),
    })
    .strict(),
};

export const upsertSymptomSchema = {
  body: z
    .object({
      date: dateInputSchema,
      symptoms: z.array(z.enum(PHYSICAL_SYMPTOMS)).max(13).optional().default([]),
      mood: z.array(z.enum(MOOD_OPTIONS)).max(9).optional().default([]),
      flow: z.enum(DAILY_FLOW_OPTIONS).nullable().optional(),
      painLevel: z.number().int().min(0).max(10).nullable().optional(),
      energyLevel: z.number().int().min(1).max(5).nullable().optional(),
      sleepQuality: z.number().int().min(1).max(5).nullable().optional(),
      notes: z.string().trim().max(2000).nullable().optional(),
    })
    .strict(),
};

export const updateSymptomSchema = {
  params: menstrualIdParamSchema.params,
  body: z
    .object({
      date: dateInputSchema.optional(),
      symptoms: z.array(z.enum(PHYSICAL_SYMPTOMS)).max(13).optional(),
      mood: z.array(z.enum(MOOD_OPTIONS)).max(9).optional(),
      flow: z.enum(DAILY_FLOW_OPTIONS).nullable().optional(),
      painLevel: z.number().int().min(0).max(10).nullable().optional(),
      energyLevel: z.number().int().min(1).max(5).nullable().optional(),
      sleepQuality: z.number().int().min(1).max(5).nullable().optional(),
      notes: z.string().trim().max(2000).nullable().optional(),
    })
    .strict(),
};

export const listSymptomsSchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).optional().default(1),
      limit: z.coerce.number().int().min(1).max(100).optional().default(31),
      date: dateInputSchema.optional(),
      month: z.coerce.number().int().min(1).max(12).optional(),
      year: z.coerce.number().int().min(2000).max(2100).optional(),
      startDate: dateInputSchema.optional(),
      endDate: dateInputSchema.optional(),
    })
    .strict()
    .refine(
      (q) => {
        if (!q.startDate || !q.endDate) return true;
        const startYmd = normalizeDateInputToYmd(q.startDate);
        const endYmd = normalizeDateInputToYmd(q.endDate);
        return Boolean(startYmd && endYmd && startYmd <= endYmd);
      },
      {
        message: 'startDate cannot be after endDate',
        path: ['startDate'],
      }
    ),
};

export const calendarQuerySchema = {
  query: z
    .object({
      month: z.coerce.number().int().min(1).max(12),
      year: z.coerce.number().int().min(2000).max(2100),
    })
    .strict(),
};
