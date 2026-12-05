import { useState } from 'react'
import { Link } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Card, Input } from '@/components/ui/index.js'
import { forgotPasswordRequest } from '@/services/auth.js'
import { forgotPasswordSchema } from '@/utils/validators/auth.js'

export default function ForgotPasswordPage() {
  const { t } = useTranslation('auth')
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })
  const submit = async ({ email }) => {
    setNotice('')
    setErrorMessage('')
    try {
      const result = await forgotPasswordRequest(email)
      setNotice(
        result?.emailDeliveryAvailable === false
          ? t('emailDeliveryUnavailable')
          : t('requestAccepted'),
      )
    } catch (error) {
      setErrorMessage(
        error.status === 429
          ? t('rateLimited', { seconds: error.retryAfterSeconds ?? 60 })
          : t('forgotFailure'),
      )
    }
  }
  return (
    <Card
      title={t('forgotTitle')}
      description={t('forgotDescription')}
      className="w-full max-w-md p-7"
    >
      {notice ? (
        <p role="status" aria-live="polite" className="mt-5 text-sm leading-6 text-muted">
          {notice}
        </p>
      ) : (
        <form className="mt-5 grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
          <Input
            label={t('email')}
            type="email"
            autoComplete="email"
            {...register('email')}
            error={errors.email?.message}
          />
          {errorMessage && (
            <p role="alert" className="text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {t('sendResetRequest')}
          </Button>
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
