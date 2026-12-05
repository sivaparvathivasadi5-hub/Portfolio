import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button, Card } from '@/components/ui/index.js'
import { useAuth } from '@/context/AuthContext.jsx'

export default function AccountStatusPage() {
  const { t } = useTranslation('auth')
  const { user, status, logout } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  const suspended = status === 'suspended'
  return (
    <Card
      title={suspended ? t('accountSuspendedTitle') : t('accountInactiveTitle')}
      description={suspended ? t('accountSuspendedDescription') : t('accountInactiveDescription')}
      className="w-full max-w-lg p-7"
    >
      <Button variant="secondary" className="mt-5" onClick={() => void logout()}>
        {t('signOut')}
      </Button>
    </Card>
  )
}
