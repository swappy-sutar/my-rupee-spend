import mongoose from 'mongoose';
import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';
import {
  TRANSPORT_TYPES,
  TRIP_ACTIVITY_TYPES,
  TRIP_PURPOSES,
  TRIP_STATUSES,
} from '../constants/tripConstants.js';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid ID format' });

const dateInputSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), { message: 'Invalid date format' });

const safeUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .refine((val) => /^https?:\/\//i.test(val), { message: 'URL must use http or https' });

export const tripIdParamSchema = {
  params: z.object({ tripId: objectIdSchema }).strict(),
};

export const tripActivityParamSchema = {
  params: z
    .object({
      tripId: objectIdSchema,
      activityId: objectIdSchema,
    })
    .strict(),
};

export const tripExpenseParamSchema = {
  params: z
    .object({
      tripId: objectIdSchema,
      expenseId: objectIdSchema,
    })
    .strict(),
};

export const createTripSchema = {
  body: z
    .object({
      title: z.string().trim().min(2, 'Title must be at least 2 characters').max(120),
      startLocation: z.string().trim().min(2, 'Starting location is required').max(120),
      destination: z.string().trim().min(2, 'Destination is required').max(120),
      startDate: dateInputSchema,
      endDate: dateInputSchema,
      purpose: z.enum(TRIP_PURPOSES).default('leisure'),
      transportType: z.enum(TRANSPORT_TYPES).default('car'),
      tripType: z.enum(['solo', 'shared']).default('solo'),
      status: z.enum(TRIP_STATUSES).default('planned'),
      startOdometer: z.number().min(0).nullable().optional(),
      endOdometer: z.number().min(0).nullable().optional(),
      totalDistanceKm: z.number().min(0).nullable().optional(),
      description: z.string().trim().max(1000).optional().default(''),
      photos: z.array(safeUrlSchema).max(10).optional().default([]),
    })
    .strict()
    .refine((d) => new Date(d.endDate) >= new Date(d.startDate), {
      message: 'End date cannot be before start date',
      path: ['endDate'],
    })
    .refine(
      (d) =>
        d.startOdometer === null ||
        d.startOdometer === undefined ||
        d.endOdometer === null ||
        d.endOdometer === undefined ||
        d.endOdometer >= d.startOdometer,
      {
        message: 'Ending odometer cannot be less than starting odometer',
        path: ['endOdometer'],
      }
    ),
};

export const updateTripSchema = {
  params: tripIdParamSchema.params,
  body: z
    .object({
      title: z.string().trim().min(2).max(120).optional(),
      startLocation: z.string().trim().min(2).max(120).optional(),
      destination: z.string().trim().min(2).max(120).optional(),
      startDate: dateInputSchema.optional(),
      endDate: dateInputSchema.optional(),
      purpose: z.enum(TRIP_PURPOSES).optional(),
      transportType: z.enum(TRANSPORT_TYPES).optional(),
      status: z.enum(TRIP_STATUSES).optional(),
      startOdometer: z.number().min(0).nullable().optional(),
      endOdometer: z.number().min(0).nullable().optional(),
      totalDistanceKm: z.number().min(0).nullable().optional(),
      description: z.string().trim().max(1000).optional(),
      photos: z.array(safeUrlSchema).max(10).optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const listTripsQuerySchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      status: z.enum(TRIP_STATUSES).optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
};

export const createActivitySchema = {
  params: tripIdParamSchema.params,
  body: z
    .object({
      activityType: z.enum(TRIP_ACTIVITY_TYPES).default('visited_place'),
      name: z.string().trim().min(1, 'Activity name is required').max(120),
      location: z.string().trim().max(160).optional().default(''),
      activityAt: dateInputSchema,
      notes: z.string().trim().max(1000).optional().default(''),
      expenseId: objectIdSchema.nullable().optional(),
      photoUrl: safeUrlSchema.nullable().optional(),
    })
    .strict(),
};

export const updateActivitySchema = {
  params: tripActivityParamSchema.params,
  body: z
    .object({
      activityType: z.enum(TRIP_ACTIVITY_TYPES).optional(),
      name: z.string().trim().min(1).max(120).optional(),
      location: z.string().trim().max(160).optional(),
      activityAt: dateInputSchema.optional(),
      notes: z.string().trim().max(1000).optional(),
      expenseId: objectIdSchema.nullable().optional(),
      photoUrl: safeUrlSchema.nullable().optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const linkTripExpenseSchema = {
  params: tripIdParamSchema.params,
  body: z
    .object({
      expenseId: objectIdSchema,
    })
    .strict(),
};

export const createTripExpenseSchema = {
  params: tripIdParamSchema.params,
  body: z
    .object({
      title: z.string().trim().min(1, 'Title is required').max(120),
      amountPaise: z.number().int('Amount must be integer paise').min(1).max(100_000_000_00),
      categoryId: objectIdSchema,
      description: z.string().trim().max(300).optional().default(''),
      expenseDate: dateInputSchema.optional(),
      paymentMethod: z.enum(PAYMENT_METHODS).default('upi'),
      notes: z.string().trim().max(1000).optional().default(''),
    })
    .strict(),
};
