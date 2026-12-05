import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Card } from '@/components/ui/index.js'
import { Button, Input } from '@/components/ui/index.js'
import { useAuth } from '@/context/AuthContext.jsx'
import { loginSchema } from '@/utils/validators/auth.js'
import { postLoginPath } from '@/routes/guards.jsx'

export default function LoginPage() {
  const { t } = useTranslation('auth')
  const { login } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const submit = async (values) => {
    setServerError('')
    try {
      const user = await login(values)
      navigate(postLoginPath(user), { replace: true })
    } catch (error) {
      setServerError(
        error.status === 429
          ? t('rateLimited', { seconds: error.retryAfterSeconds ?? 60 })
          : t('loginFailure'),
      )
    }
  }

  return (
    <Card title={t('title')} description={t('description')} className="w-full max-w-md p-7">
      <form className="mt-5 grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
        <Input
          label={t('email')}
          type="email"
          autoComplete="username"
          {...register('email')}
          error={errors.email?.message}
        />
        <div>
          <div className="flex items-end gap-2">
            <Input
              className="min-w-0 flex-1"
              label={t('password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              {...register('password')}
              error={errors.password?.message}
            />
            <button
              type="button"
              className="mb-1 rounded-lg p-2 text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600"
              aria-label={showPassword ? t('hidePassword') : t('showPassword')}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {serverError && (
          <p role="alert" aria-live="polite" className="text-sm text-red-700">
            {serverError}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? t('signingIn') : t('signIn')}
        </Button>
        <div className="flex flex-wrap justify-between gap-3 text-sm">
          <Link
            className="font-medium text-leaf-700 underline-offset-4 hover:underline"
            to="/forgot-password"
          >
            {t('forgotLink')}
          </Link>
          {import.meta.env.VITE_ENABLE_REGISTRATION === 'true' && (
            <Link
              className="font-medium text-leaf-700 underline-offset-4 hover:underline"
              to="/register"
            >
              {t('registerLink')}
            </Link>
          )}
        </div>
      </form>
    </Card>
  )
}
