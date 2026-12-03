import { z } from 'zod';
import { CATEGORY_ICON_KEYS } from '../utils/categoryIcons';

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(40, 'Max 40 characters'),
  type: z.enum(['expense', 'income', 'both'], { message: 'Select a category type' }),
  icon: z
    .string()
    .trim()
    .refine((val) => CATEGORY_ICON_KEYS.includes(val), { message: 'Select a valid icon' }),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Enter a valid 6-digit hex color'),
});
