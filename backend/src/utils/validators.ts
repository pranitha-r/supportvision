import { z } from 'zod';
import { UserRole } from '../types';

export const registerSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(6).max(128),
  // Admin accounts cannot be self-registered through the public endpoint.
  role: z.enum([UserRole.Agent, UserRole.Customer]).default(UserRole.Customer),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1),
});

export const createSessionSchema = z.object({
  title: z.string().min(1).max(120).trim().default('Support Session'),
});

export const joinSessionSchema = z.object({
  inviteToken: z.string().min(10),
});

export const endSessionSchema = z.object({
  sessionId: z.string().min(1),
});

export const createMessageSchema = z.object({
  sessionId: z.string().min(1),
  content: z.string().min(1).max(4000),
  fileId: z.string().optional(),
});

export const recordingActionSchema = z.object({
  sessionId: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
