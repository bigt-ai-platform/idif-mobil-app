import { z } from 'zod';

export const signInSchema = z.object({
  pschentrixId: z.string().min(1, 'Pschentrix ID is required'),
  password: z.string().min(1, 'Password is required'),
});

export type SignInFormData = z.infer<typeof signInSchema>;

export const registerIdentitySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  pschentrixId: z.string().min(3, 'Pschentrix ID must be at least 3 characters'),
});

export const registerSecuritySchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
  pin: z.string().length(6, 'PIN must be exactly 6 digits').regex(/^\d+$/, 'PIN must contain only numbers'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Please enter your Pschentrix ID or Email'),
});

export type ForgotPasswordData = z.infer<typeof forgotPasswordSchema>;
