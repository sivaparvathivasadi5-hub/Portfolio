import { z } from 'zod'

export const adminUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
})

export const statusReasonSchema = z.object({
  reason: z.string().trim().min(5).max(500),
})

export const reviewDecisionSchema = z.object({
  feedback: z.string().trim().max(2000),
})
