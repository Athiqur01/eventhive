// src/modules/auth/auth.validation.ts
import { z } from 'zod';

const emailField = z.string().trim().toLowerCase().max(255).email('A valid email is required');

export const SignupSchema = z.object({
  name: z.string().trim().min(1).max(255),
  email: emailField,
  password: z.string().min(4).max(72),
  role: z.enum(['attendee', 'organizer']).default('attendee'),
}).strict();

export const LoginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
}).strict();

export type SignupInput = z.infer<typeof SignupSchema>;
export type LoginInput= z.infer<typeof LoginSchema>