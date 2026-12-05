import { useState } from 'react'
import { Link } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Card, Input } from '@/components/ui/index.js'
import { registerUserRequest } from '@/services/auth.js'
import { registrationSchema } from '@/utils/validators/auth.js'

export default function RegisterPage() {
  const { t } = useTranslation('auth')
  const [complete, setComplete] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })
  const submit = async ({ name, email, password }) => {
    setErrorMessage('')
    try {
      await registerUserRequest({ name, email, password })
      setComplete(true)
    } catch {
      // A generic response avoids exposing whether an email already has an account.
      setErrorMessage(t('registrationFailure'))
    }
  }
  return (
    <Card
      title={t('registerTitle')}
      description={t('registerDescription')}
      className="w-full max-w-md p-7"
    >
      {complete ? (
        <p role="status" aria-live="polite" className="mt-5 text-sm text-muted">
          {t('registrationSuccess')}
        </p>
      ) : (
        <form className="mt-5 grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
          <Input
            label={t('fullName')}
            autoComplete="name"
            {...register('name')}
            error={errors.name?.message}
          />
          <Input
            label={t('email')}
            type="email"
            autoComplete="email"
            {...register('email')}
            error={errors.email?.message}
          />
          <Input
            label={t('password')}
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
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {t('createAccount')}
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
