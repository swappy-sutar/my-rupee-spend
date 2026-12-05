import { z } from 'zod';

function isValidTimeZone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must not exceed 72 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/\d/, 'Password must include at least one number');

const timezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine(isValidTimeZone, { message: 'Invalid IANA timezone' });

export const registerSchema = {
  body: z
    .object({
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
      email: z.string().trim().toLowerCase().email('Valid email is required'),
      password: passwordSchema,
      gender: z.enum(['female', 'male']).optional(),
      timezone: timezoneSchema.optional(),
    })
    .strict(),
};

export const loginSchema = {
  body: z
    .object({
      email: z.string().trim().toLowerCase().email('Valid email is required'),
      password: z.string().min(1, 'Password is required').max(72),
    })
    .strict(),
};

export const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
      avatarUrl: z
        .string()
        .trim()
        .url('avatarUrl must be a valid URL')
        .refine((val) => /^https?:\/\//i.test(val), {
          message: 'avatarUrl must use http or https',
        })
        .nullable()
        .optional(),
      timezone: timezoneSchema.optional(),
      gender: z.enum(['female', 'male']).optional(),
    })
    .strict()
    .refine(
      (data) =>
        data.name !== undefined ||
        data.avatarUrl !== undefined ||
        data.timezone !== undefined ||
        data.gender !== undefined,
      { message: 'At least one profile field must be provided' }
    ),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required').max(72),
      newPassword: passwordSchema,
    })
    .strict()
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: 'New password must be different from current password',
      path: ['newPassword'],
    }),
};
