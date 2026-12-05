import { useTranslation } from 'react-i18next'
import { useOnlineStatus } from '@/hooks/useOnlineStatus.js'

export default function OfflineBanner() {
  const { t } = useTranslation()
  const online = useOnlineStatus()
  const offline = !online
  if (!offline) return null
  return (
    <div
      role="status"
      className="bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-950"
    >
      {t('system.offline')}
    </div>
  )
}
