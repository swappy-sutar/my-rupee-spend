import mongoose from 'mongoose';
import { z } from 'zod';
import {
  LOCATION_TYPES,
  PRODUCT_PRESETS,
  PROTECTION_METHODS,
  VISIBILITY_MODES,
} from '../models/IntimacyRecord.js';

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

const dailyRoundItemSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
    rounds: z.number().int().min(0).max(50),
  })
  .strict();

const recordBodyShape = {
  recordDate: dateInputSchema,
  endDate: dateInputSchema.nullable().optional(),
  hasTime: z.boolean().optional().default(false),
  dailyRounds: z.array(dailyRoundItemSchema).max(31).optional().default([]),
  partnerId: objectIdSchema.nullable().optional(),
  locationType: z.enum(LOCATION_TYPES).nullable().optional(),
  locationLabel: z.string().trim().max(120).nullable().optional(),
  roundsCount: z.number().int().min(0).max(500).nullable().optional(),
  protectionMethods: z.array(z.enum(PROTECTION_METHODS)).max(17).optional().default([]),
  productsUsed: z.array(z.enum(PRODUCT_PRESETS)).max(19).optional().default([]),
  customProducts: z.array(z.string().trim().min(1).max(60)).max(10).optional().default([]),
  notes: z.string().trim().max(2000).nullable().optional(),
  experienceRating: z.number().int().min(1).max(5).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  visibility: z.enum(VISIBILITY_MODES).optional().default('private'),
};

export const intimacyRecordIdParamSchema = {
  params: z.object({ id: objectIdSchema }).strict(),
};

export const createIntimacyRecordSchema = {
  body: z
    .object(recordBodyShape)
    .strict()
    .refine(
      (b) => !b.endDate || new Date(b.endDate) >= new Date(b.recordDate),
      { message: 'endDate cannot be before recordDate', path: ['endDate'] }
    ),
};

export const updateIntimacyRecordSchema = {
  params: intimacyRecordIdParamSchema.params,
  body: z
    .object({
      recordDate: dateInputSchema.optional(),
      endDate: dateInputSchema.nullable().optional(),
      hasTime: z.boolean().optional(),
      dailyRounds: z.array(dailyRoundItemSchema).max(31).optional(),
      partnerId: objectIdSchema.nullable().optional(),
      locationType: z.enum(LOCATION_TYPES).nullable().optional(),
      locationLabel: z.string().trim().max(120).nullable().optional(),
      roundsCount: z.number().int().min(0).max(500).nullable().optional(),
      protectionMethods: z.array(z.enum(PROTECTION_METHODS)).max(17).optional(),
      productsUsed: z.array(z.enum(PRODUCT_PRESETS)).max(19).optional(),
      customProducts: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
      notes: z.string().trim().max(2000).nullable().optional(),
      experienceRating: z.number().int().min(1).max(5).nullable().optional(),
      tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
      visibility: z.enum(VISIBILITY_MODES).optional(),
    })
    .strict()
    .refine(
      (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
      { message: 'startDate cannot be after endDate', path: ['startDate'] }
    ),
};

export const listIntimacyRecordsSchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).optional().default(1),
      limit: z.coerce.number().int().min(1).max(100).optional().default(20),
      search: z.string().trim().max(100).optional(),
      month: z.coerce.number().int().min(1).max(12).optional(),
      year: z.coerce.number().int().min(2000).max(2100).optional(),
      startDate: dateInputSchema.optional(),
      endDate: dateInputSchema.optional(),
      locationType: z.enum(LOCATION_TYPES).optional(),
      protectionMethod: z.enum(PROTECTION_METHODS).optional(),
      visibility: z.enum(VISIBILITY_MODES).optional(),
    })
    .strict()
    .refine(
      (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
      { message: 'startDate cannot be after endDate', path: ['startDate'] }
    ),
};

export const intimacyCalendarSchema = {
  query: z
    .object({
      month: z.coerce.number().int().min(1).max(12),
      year: z.coerce.number().int().min(2000).max(2100),
    })
    .strict(),
};

export const intimacyStatisticsSchema = {
  query: z
    .object({
      range: z
        .enum(['this_month', 'last_month', 'last_3_months', 'this_year', 'all', 'custom'])
        .optional()
        .default('this_month'),
      scope: z.enum(['own', 'all']).optional().default('own'),
      startDate: dateInputSchema.optional(),
      endDate: dateInputSchema.optional(),
      year: z.coerce.number().int().min(2000).max(2100).optional(),
    })
    .strict()
    .refine(
      (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
      { message: 'startDate cannot be after endDate', path: ['startDate'] }
    ),
};

export const toggleIntimacySharingSchema = {
  params: intimacyRecordIdParamSchema.params,
  body: z
    .object({
      visibility: z.enum(VISIBILITY_MODES),
      partnerId: objectIdSchema.nullable().optional(),
    })
    .strict(),
};

export const updateIntimacyConsentSchema = {
  body: z
    .object({
      partnerId: objectIdSchema,
      enabled: z.boolean(),
      retentionPolicy: z
        .enum(['revoke_access_immediately', 'delete_shared_records'])
        .optional(),
    })
    .strict(),
};

export const submitPartnerReviewSchema = {
  params: intimacyRecordIdParamSchema.params,
  body: z
    .object({
      rating: z.number().int().min(1).max(5).nullable().optional(),
      note: z.string().trim().max(1000).nullable().optional(),
    })
    .strict()
    .refine(
      (b) => (b.rating !== null && b.rating !== undefined) || Boolean(b.note && b.note.trim()),
      { message: 'Provide a rating or a short review note' }
    ),
};
