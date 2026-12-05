import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Select, Skeleton } from '@/components/ui/index.js'
import AccessibleBarChart from '@/components/analytics/AccessibleBarChart.jsx'
import { useMyAnalytics } from '@/hooks/usePhase10.js'
import { formatNumber } from '@/utils/formatters.js'
import { normalizeReferrerSource } from '@/utils/analytics.js'
import { PortfolioLoadError } from './UserStates.jsx'

const ranges = ['7d', '30d', '90d']

function MetricCard({ title, value }) {
  const { t } = useTranslation('user')
  const parsed = Number(value)
  return (
    <Card>
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-3 font-display text-3xl font-bold tabular-nums">
        {value !== null && value !== undefined && value !== '' && Number.isFinite(parsed)
          ? formatNumber(parsed)
          : t('analytics.notReported')}
      </p>
    </Card>
  )
}

export default function UserAnalyticsPage() {
  const { t } = useTranslation(['user', 'common'])
  const [range, setRange] = useState('30d')
  const query = useMyAnalytics(range)
  const data = query.data || {}
  const totals = data.totals || data.summary || {}
  const views = data.viewsOverTime || []
  const clicks = data.linkClicksOverTime || []
  const referrers = Array.isArray(data.referrers)
    ? data.referrers
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          ...item,
          source: normalizeReferrerSource(item.source, t('analytics.otherSource')),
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

      <p className="rounded-xl border border-line bg-canvas p-4 text-sm leading-6 text-muted">
        {t('analytics.privacyNotice')}
      </p>

      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-64 sm:col-span-2" />
        </div>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => query.refetch()} />
      ) : (
        <>
          <section aria-label={t('analytics.summary')} className="grid gap-4 sm:grid-cols-2">
            <MetricCard title={t('analytics.views')} value={totals.views} />
            <MetricCard title={t('analytics.linkClicks')} value={totals.linkClicks} />
          </section>
          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <AccessibleBarChart title={t('analytics.views')} data={views} />
            </Card>
            <Card>
              <AccessibleBarChart title={t('analytics.linkClicks')} data={clicks} />
            </Card>
          </div>
          <Card title={t('analytics.referrers')}>
            <AccessibleBarChart
              title={t('analytics.referrers')}
              data={referrers}
              nameKey="source"
            />
          </Card>
        </>
      )}
    </div>
  )
}
