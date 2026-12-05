import { z } from 'zod';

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

export const dashboardQuerySchema = {
  query: z
    .object({
      period: z
        .enum(['today', 'this_week', 'this_month', 'last_month', 'this_year', 'custom'])
        .default('this_month'),
      startDate: calendarDateSchema.optional(),
      endDate: calendarDateSchema.optional(),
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
