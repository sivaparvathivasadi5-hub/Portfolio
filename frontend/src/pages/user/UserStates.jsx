import React from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, EmptyState, Skeleton } from '@/components/ui/index.js'

const statusTone = {
  draft: 'neutral',
  submitted: 'warning',
  approved: 'success',
  rejected: 'danger',
  published: 'success',
}

export function PortfolioStatus({ status = 'draft' }) {
  const { t } = useTranslation('user')
  const normalized = String(status).toLowerCase().replaceAll('-', '_')
  return (
    <Badge tone={statusTone[normalized] || 'neutral'}>
      {t(`status.${normalized}`, { defaultValue: t('status.draft') })}
    </Badge>
  )
}

export function PortfolioLoading({ count = 3 }) {
  return (
    <div className="grid gap-3" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-2xl border border-line p-4">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </div>
      ))}
    </div>
  )
}

export function PortfolioLoadError({ onRetry }) {
  const { t } = useTranslation('user')
  return (
    <EmptyState
      title={t('emptyErrorTitle')}
      description={t('emptyErrorDescription')}
      action={
        <Button variant="secondary" onClick={onRetry}>
          {t('retry')}
        </Button>
      }
    />
  )
}

export function VisibilityLabel({ isPublic }) {
  const { t } = useTranslation('user')
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium ${isPublic ? 'text-emerald-800 dark:text-emerald-200' : 'text-muted'}`}
    >
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${isPublic ? 'bg-emerald-600' : 'bg-slate-400'}`}
      />
      {isPublic ? t('publicIndicator') : t('privateIndicator')}
    </span>
  )
}
