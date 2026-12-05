import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useNotifications } from '@/hooks/usePhase10.js'

export default function NotificationBell({ base }) {
  const { t } = useTranslation('common')
  const query = useNotifications({ page: 1, pageSize: 1 })
  const count = query.data?.unreadCount
  const label =
    count === null || count === undefined
      ? t('notifications.bell')
      : t('notifications.bellUnread', { count })
  return (
    <Link
      to={`${base}/notifications`}
      aria-label={label}
      className="relative inline-flex size-10 items-center justify-center rounded-full border border-line text-ink hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600 dark:text-[#edf2ec]"
    >
      <Bell size={18} aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 min-w-5 rounded-full bg-leaf-700 px-1 text-center text-[10px] font-bold leading-5 text-white"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
