import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Card, Input } from '@/components/ui/index.js'
import { resetPasswordRequest } from '@/services/auth.js'
import { resetPasswordSchema } from '@/utils/validators/auth.js'

export default function ResetPasswordPage() {
  const { t } = useTranslation('auth')
  const [searchParams] = useSearchParams()
  const [complete, setComplete] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const token = searchParams.get('token') || ''
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })
  const submit = async ({ password }) => {
    setErrorMessage('')
    try {
      await resetPasswordRequest({ token, password })
      setComplete(true)
    } catch (error) {
      setErrorMessage(
        error.status === 429
          ? t('rateLimited', { seconds: error.retryAfterSeconds ?? 60 })
          : t('resetFailure'),
      )
    }
  }
  return (
    <Card
      title={t('resetTitle')}
      description={t('resetDescription')}
      className="w-full max-w-md p-7"
    >
      {complete ? (
        <p role="status" aria-live="polite" className="mt-5 text-sm text-muted">
          {t('resetSuccess')}
        </p>
      ) : (
        <form className="mt-5 grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
          <Input
            label={t('newPassword')}
            type="password"
            autoComplete="new-password"
            {...register('password')}
            error={errors.password?.message}
          />
          <Input
            label={t('confirmPassword')}
            type="password"
            autoComplete="new-password"
            {...register('confirmPassword')}
            error={errors.confirmPassword?.message}
          />
          {errorMessage && (
            <p role="alert" className="text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting || !token} className="w-full">
            {t('resetPassword')}
          </Button>
          {!token && (
            <p role="alert" className="text-sm text-red-700">
              {t('resetFailure')}
            </p>
          )}
        </form>
      )}
      <Link
        className="mt-5 inline-block text-sm font-medium text-leaf-700 underline-offset-4 hover:underline"
        to="/login"
      >
        {t('backToSignIn')}
      </Link>
    </Card>
  )
}
