import { z } from 'zod'
import i18n from '@/i18n/index.js'

const emailSchema = z.string().trim().email()
const strongPassword = z.string().min(12)

function withPasswordConfirmation(schema) {
  return schema.refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: i18n.t('validation:passwordMismatch'),
  })
}

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
})

export const forgotPasswordSchema = z.object({ email: emailSchema })

export const resetPasswordSchema = withPasswordConfirmation(
  z.object({
    password: strongPassword,
    confirmPassword: z.string().min(1),
  }),
)

export const changePasswordSchema = withPasswordConfirmation(
  z
    .object({
      newPassword: strongPassword,
      confirmPassword: z.string().min(1),
    })
    .transform(({ newPassword, confirmPassword }) => ({ password: newPassword, confirmPassword })),
)

export const registrationSchema = withPasswordConfirmation(
  z.object({
    name: z.string().trim().min(2),
    email: emailSchema,
    password: strongPassword,
    confirmPassword: z.string().min(1),
  }),
)
