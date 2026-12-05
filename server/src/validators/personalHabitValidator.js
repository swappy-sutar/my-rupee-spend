import mongoose from 'mongoose';
import { z } from 'zod';
import {
  HABIT_MOODS,
  HABIT_TIMES_OF_DAY,
  HABIT_VISIBILITY,
} from '../models/PersonalHabitRecord.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid ID format' });

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), { message: 'Invalid date format' });

export const personalHabitIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

const habitBodyShape = {
  recordDate: dateInputSchema,
  hasTime: z.boolean().optional().default(false),
  timeOfDay: z.enum(HABIT_TIMES_OF_DAY).optional().default('night'),
  mood: z.enum(HABIT_MOODS).optional().default('relaxed'),
  satisfactionRating: z.number().int().min(1).max(5).optional().default(4),
  durationMinutes: z.number().int().min(1).max(240).nullable().optional(),
  usedItems: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  notes: z.string().trim().max(1000).nullable().optional(),
  visibility: z.enum(HABIT_VISIBILITY).optional().default('shared'),
};

export const createPersonalHabitSchema = {
  body: z.object(habitBodyShape),
};

export const updatePersonalHabitSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      recordDate: dateInputSchema.optional(),
      hasTime: z.boolean().optional(),
      timeOfDay: z.enum(HABIT_TIMES_OF_DAY).optional(),
      mood: z.enum(HABIT_MOODS).optional(),
      satisfactionRating: z.number().int().min(1).max(5).optional(),
      durationMinutes: z.number().int().min(1).max(240).nullable().optional(),
      usedItems: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
      visibility: z.enum(HABIT_VISIBILITY).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const listPersonalHabitsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    scope: z.enum(['all', 'mine', 'partner']).optional().default('all'),
    mood: z.enum(HABIT_MOODS).optional(),
    timeOfDay: z.enum(HABIT_TIMES_OF_DAY).optional(),
    month: z.coerce.number().int().min(1).max(12).optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    startDate: dateInputSchema.optional(),
    endDate: dateInputSchema.optional(),
    search: z.string().trim().max(100).optional(),
  }),
};

export const personalHabitStatsSchema = {
  query: z.object({
    period: z
      .enum(['this_month', 'last_month', 'last_3_months', 'this_year', 'all_time', 'custom'])
      .optional()
      .default('this_month'),
    scope: z.enum(['all', 'mine', 'partner']).optional().default('all'),
    startDate: dateInputSchema.optional(),
    endDate: dateInputSchema.optional(),
  }),
};
