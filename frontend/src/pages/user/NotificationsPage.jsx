import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/context/ToastContext.jsx'
import { Button, Card, EmptyState, Pagination, Skeleton } from '@/components/ui/index.js'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/usePhase10.js'
import { formatDate } from '@/utils/formatters.js'
import { PortfolioLoadError } from './UserStates.jsx'

const PAGE_SIZE = 10

function isRead(notification) {
  if (typeof notification.read === 'boolean') return notification.read
  if (typeof notification.isRead === 'boolean') return notification.isRead
  return String(notification.status || '').toLowerCase() === 'read'
}

function notificationDate(value) {
  return value && Number.isFinite(Date.parse(value))
    ? formatDate(value, { dateStyle: 'medium', timeStyle: 'short' })
    : null
}

export default function NotificationsPage() {
  const { t } = useTranslation(['common', 'user'])
  const { showToast } = useToast()
  const [page, setPage] = useState(1)
  const query = useNotifications({ page, pageSize: PAGE_SIZE })
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()
  const items = query.data?.items || []
  const unreadInPage = items.some((item) => !isRead(item))
  const busy = markRead.isPending || markAll.isPending

  const handleMarkRead = async (item) => {
    const id = item.id || item._id
    if (!id) return
    try {
      await markRead.mutateAsync(id)
    } catch {
      showToast({ title: t('notifications.updateError'), tone: 'error' })
    }
  }

  const handleMarkAll = async () => {
    try {
      await markAll.mutateAsync()
      showToast({ title: t('notifications.markAllSuccess'), tone: 'success' })
    } catch {
      showToast({ title: t('notifications.updateError'), tone: 'error' })
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('notifications.eyebrow')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {t('notifications.title')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {t('notifications.description')}
          </p>
        </div>
        {(query.data?.unreadCount > 0 || unreadInPage) && (
          <Button variant="secondary" onClick={handleMarkAll} disabled={busy}>
            {t('notifications.markAll')}
          </Button>
        )}
      </header>

      {query.isLoading ? (
        <div className="grid gap-3" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-24" />
          ))}
        </div>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={t('notifications.emptyTitle')}
          description={t('notifications.emptyDescription')}
        />
      ) : (
        <>
          <ul className="grid gap-3">
            {items.map((item, index) => {
              const read = isRead(item)
              const id = item.id || item._id || `${item.createdAt || 'notification'}-${index}`
              const date = notificationDate(item.createdAt || item.timestamp)
              return (
                <li key={id}>
                  <Card className={read ? 'opacity-80' : 'border-leaf-300'}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words font-semibold">
                            {item.title || t('notifications.systemMessage')}
                          </h2>
                          <span className="rounded-full bg-canvas px-2 py-1 text-xs font-medium">
                            {t(read ? 'notifications.read' : 'notifications.unread')}
                          </span>
                        </div>
                        {item.message || item.body ? (
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                            {item.message || item.body}
                          </p>
                        ) : null}
                        {date && (
                          <time
                            className="mt-3 block text-xs text-muted"
                            dateTime={item.createdAt || item.timestamp}
                          >
                            {date}
                          </time>
                        )}
                      </div>
                      {!read && (item.id || item._id) && (
                        <Button
                          variant="secondary"
                          onClick={() => handleMarkRead(item)}
                          disabled={busy}
                        >
                          {t('notifications.markRead')}
                        </Button>
                      )}
                    </div>
                  </Card>
                </li>
              )
            })}
          </ul>
          <Pagination
            page={query.data.page}
            pageCount={query.data.pageCount}
            onPageChange={setPage}
            label={t('notifications.pagination')}
            previousLabel={t('user:previous')}
            nextLabel={t('user:next')}
          />
        </>
      )}
    </div>
  )
}
