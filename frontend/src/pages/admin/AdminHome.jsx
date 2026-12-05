import React from 'react'
import { useTranslation } from 'react-i18next'
import { Activity, CircleCheck, FileClock, UserRound, UserRoundX, Users } from 'lucide-react'
import { Card, Skeleton } from '@/components/ui/index.js'
import { useAdminDashboard } from '@/hooks/useAdminData.js'
import { formatDate, formatNumber } from '@/utils/formatters.js'
import { AdminLoadError } from './AdminStates.jsx'

const statistics = [
  ['totalUsers', 'totalUsers', Users],
  ['activeUsers', 'activeUsers', UserRound],
  ['suspendedUsers', 'suspendedUsers', UserRoundX],
  ['pendingReviews', 'pendingReviews', FileClock],
  ['publishedPortfolios', 'published', CircleCheck],
]

export default function AdminHome() {
  const { t } = useTranslation('admin')
  const query = useAdminDashboard()
  const data = query.data?.stats || query.data?.counts || query.data || {}
  const reportedActivity = query.data?.recentActivity || query.data?.activity || []
  const activity = Array.isArray(reportedActivity) ? reportedActivity : []
  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('dashboardEyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {t('dashboardTitle')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('dashboardDescription')}</p>
      </header>
      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-busy="true">
          {statistics.map(([key]) => (
            <Skeleton key={key} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <AdminLoadError onRetry={() => query.refetch()} />
      ) : (
        <section aria-label={t('statistics')} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statistics.map(([key, labelKey, Icon]) => (
            <Card key={key} className="p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-muted">{t(labelKey)}</p>
                <span className="grid size-10 place-items-center rounded-xl bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]">
                  {React.createElement(Icon, { size: 19, 'aria-hidden': true })}
                </span>
              </div>
              <p className="mt-5 font-display text-3xl font-bold tabular-nums">
                {formatNumber(Number(data[key] ?? 0))}
              </p>
            </Card>
          ))}
        </section>
      )}

      <Card title={t('recentActivity')} description={t('recentActivityDescription')}>
        {query.isLoading ? (
          <div className="grid gap-4" aria-busy="true">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-12" />
            ))}
          </div>
        ) : query.isError ? (
          <AdminLoadError onRetry={() => query.refetch()} />
        ) : activity.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
            {t('noActivity')}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {activity.map((item, index) => (
              <li
                key={item.id || item._id || index}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-canvas text-muted">
                    <Activity size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">
                      {item.description || item.action || t('activityUpdate')}
                    </p>
                    {(item.actorName || item.subject) && (
                      <p className="mt-1 break-words text-xs text-muted">
                        {item.actorName || item.subject}
                      </p>
                    )}
                  </div>
                </div>
                {item.createdAt && (
                  <time className="pl-12 text-xs text-muted sm:pl-0" dateTime={item.createdAt}>
                    {formatDate(item.createdAt, { dateStyle: 'medium' })}
                  </time>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
