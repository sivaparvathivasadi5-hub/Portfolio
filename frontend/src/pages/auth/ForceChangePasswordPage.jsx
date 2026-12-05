import { Navigate, useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Card, Input } from '@/components/ui/index.js'
import { useAuth } from '@/context/AuthContext.jsx'
import { changePasswordSchema } from '@/utils/validators/auth.js'
import { postLoginPath } from '@/routes/guards.jsx'

export default function ForceChangePasswordPage() {
  const { t } = useTranslation('auth')
  const { user, forceChangePassword } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })
  if (!user?.mustChangePassword) return <Navigate to={postLoginPath(user)} replace />
  const submit = async ({ password }) => {
    try {
      const updatedUser = await forceChangePassword(password)
      navigate(postLoginPath(updatedUser), { replace: true })
    } catch {
      setError('root.server', { message: t('changePasswordFailure') })
    }
  }
  return (
    <Card
      title={t('forceTitle')}
      description={t('forceDescription')}
      className="w-full max-w-md p-7"
    >
      <form className="mt-5 grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
        <Input
          label={t('newPassword')}
          type="password"
          autoComplete="new-password"
          {...register('newPassword')}
          error={errors.newPassword?.message}
        />
        <Input
          label={t('confirmPassword')}
          type="password"
          autoComplete="new-password"
          {...register('confirmPassword')}
          error={errors.confirmPassword?.message}
        />
        {errors.root?.server && (
          <p role="alert" className="text-sm text-red-700">
            {errors.root.server.message}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {t('changePassword')}
        </Button>
      </form>
    </Card>
  )
}
