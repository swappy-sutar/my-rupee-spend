import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/expenseConstants';
import { rupeesToPaise } from '../utils/formatCurrency';

const paymentValues = PAYMENT_METHODS.map((m) => m.value);
const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const expenseFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(120, 'Max 120 characters'),
    amountRupees: z
      .string()
      .trim()
      .min(1, 'Amount is required')
      .refine((val) => {
        const paise = rupeesToPaise(val);
        return paise !== null && paise <= 100_000_000_00;
      }, {
        message: 'Enter a valid rupee amount (up to ₹100 Cr and 2 decimal places, > 0)',
      }),
    categoryId: z.string().trim().min(1, 'Select a category'),
    description: z.string().trim().max(300, 'Max 300 characters').optional().default(''),
    expenseDate: z.string().trim().min(1, 'Expense date is required'),
    paymentMethod: z.enum(paymentValues, { message: 'Select a payment method' }),
    notes: z.string().trim().max(1000, 'Max 1000 characters').optional().default(''),
    tripId: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((val) => !val || objectIdRegex.test(val), {
        message: 'Trip ID must be a 24-character hex ID',
      }),
    sharedTripId: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((val) => !val || objectIdRegex.test(val), {
        message: 'Shared Trip ID must be a 24-character hex ID',
      }),
  })
  .refine((data) => !(data.tripId && data.sharedTripId), {
    message: 'Use either Trip Reference or Shared Trip Reference, not both',
    path: ['sharedTripId'],
  });

export const quickCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(40),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color')
    .default('#6366F1'),
});
