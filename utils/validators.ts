import { z } from 'zod';

/** Zod validation schemas for forms */

export const signInSchema = z.object({
  pschentrixId: z
    .string()
    .min(3, 'Pschentrix ID must be at least 3 characters')
    .max(50, 'Pschentrix ID is too long'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(60),
    pschentrixId: z
      .string()
      .min(3, 'Pschentrix ID must be at least 3 characters')
      .max(50)
      .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export const publishStep1Schema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().min(10, 'Add a brief description').max(1000),
  category: z.string().min(1, 'Select a category'),
  tags: z.array(z.string()).max(10, 'Max 10 tags'),
  isPublic: z.boolean(),
});

export const createCampaignSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(20).max(2000),
  goal: z.number().min(100, 'Minimum goal is $100').max(1_000_000),
  endDate: z.string().min(1, 'Select an end date'),
});

export type SignInFormData = z.infer<typeof signInSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type PublishStep1FormData = z.infer<typeof publishStep1Schema>;
export type CreateCampaignFormData = z.infer<typeof createCampaignSchema>;
