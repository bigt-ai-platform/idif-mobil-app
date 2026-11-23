import { z } from 'zod';

/**
 * There are no account credentials: the wallet key on this device **is** the
 * account (see `services/backend/identity.ts`). Registration therefore only
 * validates the public profile; the key itself is created by the device.
 */
export const registerProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username is too long')
    .regex(/^[a-z0-9._-]+$/, 'Use lowercase letters, numbers, dots or dashes'),
});

export type RegisterProfileData = z.infer<typeof registerProfileSchema>;
