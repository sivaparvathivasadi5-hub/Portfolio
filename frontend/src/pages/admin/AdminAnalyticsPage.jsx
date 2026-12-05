import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AccessibleBarChart from '@/components/analytics/AccessibleBarChart.jsx'
import { Card, Select, Skeleton } from '@/components/ui/index.js'
import { useAdminAnalytics } from '@/hooks/usePhase10.js'
import { formatNumber } from '@/utils/formatters.js'
import { AdminLoadError } from './AdminStates.jsx'

const ranges = ['7d', '30d', '90d']

function TurnaroundMetric({ label, value }) {
  const { t } = useTranslation()
  const hours = Number(value)
  return (
    <div className="rounded-xl border border-line p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">
        {value !== null &&
        value !== undefined &&
        value !== '' &&
        Number.isFinite(hours) &&
        hours >= 0
          ? t('analytics.hoursValue', { value: formatNumber(hours, { maximumFractionDigits: 1 }) })
          : t('analytics.notReported')}
      </p>
    </div>
  )
}

export default function AdminAnalyticsPage() {
  const { t } = useTranslation('admin')
  const [range, setRange] = useState('30d')
  const query = useAdminAnalytics(range)
  const data = query.data || {}
  const turnaround = data.reviewTurnaround || {}
  const statuses = Array.isArray(data.portfolioStatuses)
    ? data.portfolioStatuses.map((item) => ({
        ...item,
        status: t(`status.${String(item.status || '').toLowerCase()}`, {
          defaultValue: item.status || t('analytics.notReported'),
        }),
      }))
    : []

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('analytics.eyebrow')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {t('analytics.title')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {t('analytics.description')}
          </p>
        </div>
        <Select
          label={t('analytics.rangeLabel')}
          value={range}
          onChange={(event) => setRange(event.target.value)}
        >
          {ranges.map((value) => (
            <option key={value} value={value}>
              {t(`analytics.range${value}`)}
            </option>
          ))}
        </Select>
      </header>

      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
          <Skeleton className="h-64 sm:col-span-2" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-64 sm:col-span-2" />
        </div>
      ) : query.isError ? (
        <AdminLoadError onRetry={() => query.refetch()} />
      ) : (
        <>
          <Card>
            <AccessibleBarChart
              title={t('analytics.usersOverTime')}
              data={data.usersOverTime || []}
            />
          </Card>
          <Card title={t('analytics.reviewTurnaround')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TurnaroundMetric
                label={t('analytics.averageTurnaround')}
                value={turnaround.averageHours}
              />
              <TurnaroundMetric
                label={t('analytics.medianTurnaround')}
                value={turnaround.medianHours}
              />
            </div>
          </Card>
          <Card>
            <AccessibleBarChart
              title={t('analytics.statusDistribution')}
              data={statuses}
              nameKey="status"
            />
          </Card>
        </>
      )}
    </div>
  )
}
