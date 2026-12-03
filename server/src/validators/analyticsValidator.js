import { z } from 'zod';

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const dashboardQuerySchema = {
  query: z
    .object({
      period: z
        .enum(['today', 'this_week', 'this_month', 'last_month', 'this_year', 'custom'])
        .default('this_month'),
      startDate: z.string().trim().regex(dateOnlyRegex, 'startDate must be YYYY-MM-DD').optional(),
      endDate: z.string().trim().regex(dateOnlyRegex, 'endDate must be YYYY-MM-DD').optional(),
    })
    .strict()
    .refine(
      (q) => q.period !== 'custom' || (Boolean(q.startDate) && Boolean(q.endDate)),
      {
        message: 'startDate and endDate are required when period is custom',
        path: ['startDate'],
      }
    )
    .refine(
      (q) => !q.startDate || !q.endDate || q.startDate <= q.endDate,
      {
        message: 'startDate cannot be after endDate',
        path: ['startDate'],
      }
    ),
};
