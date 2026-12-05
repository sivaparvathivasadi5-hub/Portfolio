import React from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, EmptyState, Skeleton } from '@/components/ui/index.js'

const statusTones = {
  active: 'success',
  approved: 'success',
  published: 'success',
  suspended: 'danger',
  rejected: 'danger',
  inactive: 'warning',
  pending: 'warning',
  submitted: 'warning',
  in_review: 'warning',
}

export function StatusBadge({ status }) {
  const { t } = useTranslation('admin')
  const normalized = String(status || 'unknown')
    .toLowerCase()
    .replaceAll('-', '_')
  const key = `status.${normalized}`
  const label = t(key, { defaultValue: String(status || t('status.unknown')) })
  return <Badge tone={statusTones[normalized] || 'neutral'}>{label}</Badge>
}

export function LoadingList({ count = 4 }) {
  return (
    <div className="grid gap-3" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-xl border border-line p-4">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </div>
      ))}
    </div>
  )
}

export function AdminLoadError({ onRetry }) {
  const { t } = useTranslation('admin')
  return (
    <EmptyState
      title={t('loadErrorTitle')}
      description={t('loadErrorDescription')}
      action={
        <Button variant="secondary" onClick={onRetry}>
          {t('retry')}
        </Button>
      }
    />
  )
}
