import { z } from 'zod';
import {
  TRANSPORT_TYPES,
  TRIP_ACTIVITY_TYPES,
  TRIP_PURPOSES,
  TRIP_STATUSES,
} from '../constants/tripConstants';

const purposeValues = TRIP_PURPOSES.map((p) => p.value);
const transportValues = TRANSPORT_TYPES.map((t) => t.value);
const statusValues = TRIP_STATUSES.map((s) => s.value);
const activityValues = TRIP_ACTIVITY_TYPES.map((a) => a.value);

const optionalNumber = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine((v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= 0), {
    message: 'Must be a valid number >= 0',
  });

export const tripFormSchema = z
  .object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(120),
    startLocation: z.string().trim().min(2, 'Starting location is required').max(120),
    destination: z.string().trim().min(2, 'Destination is required').max(120),
    startDate: z.string().trim().min(1, 'Start date is required'),
    endDate: z.string().trim().min(1, 'End date is required'),
    purpose: z.enum(purposeValues),
    transportType: z.enum(transportValues),
    status: z.enum(statusValues),
    tripType: z.enum(['solo', 'shared']).default('solo'),
    startOdometer: optionalNumber,
    endOdometer: optionalNumber,
    totalDistanceKm: optionalNumber,
    description: z.string().trim().max(1000).optional().default(''),
    photosText: z.string().trim().optional().default(''),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: 'End date cannot be before start date',
    path: ['endDate'],
  })
  .refine(
    (d) =>
      !d.startOdometer ||
      !d.endOdometer ||
      Number(d.endOdometer) >= Number(d.startOdometer),
    {
      message: 'Ending odometer cannot be less than starting odometer',
      path: ['endOdometer'],
    }
  );

export const activityFormSchema = z.object({
  activityType: z.enum(activityValues),
  name: z.string().trim().min(1, 'Activity name is required').max(120),
  location: z.string().trim().max(160).optional().default(''),
  activityAt: z.string().trim().min(1, 'Date and time is required'),
  notes: z.string().trim().max(1000).optional().default(''),
  expenseId: z.string().trim().optional().default(''),
  photoUrl: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => !v || /^https?:\/\//i.test(v), {
      message: 'Photo URL must start with http:// or https://',
    }),
});
