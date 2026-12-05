import React from 'react'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowUpRight } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Pagination,
  Skeleton,
  Table,
} from '@/components/ui/index.js'
import { useAdminReviews } from '@/hooks/useAdminData.js'
import { formatDate } from '@/utils/formatters.js'
import { AdminLoadError, StatusBadge } from './AdminStates.jsx'

const PAGE_SIZE = 8

function ReviewCard({ review, t }) {
  const id = review.id || review._id
  return (
    <article className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:bg-[#202923]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words font-semibold">
            {review.portfolio?.title || review.title || review.user?.name || t('untitledPortfolio')}
          </h2>
          <p className="mt-1 break-words text-sm text-muted">
            {review.user?.name || review.owner?.name || review.email || t('unknownUser')}
          </p>
        </div>
        <StatusBadge status={review.status || 'submitted'} />
      </div>
      <p className="mt-4 text-xs text-muted">
        {t('submittedAt')}:{' '}
        {review.submittedAt || review.createdAt
          ? formatDate(review.submittedAt || review.createdAt, { dateStyle: 'medium' })
          : '—'}
      </p>
      <Link
        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600 dark:text-[#edf2ec]"
        to={`/admin/reviews/${encodeURIComponent(id)}`}
        state={{ review }}
      >
        {t('openReview')}
        <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </article>
  )
}

export default function ReviewQueuePage() {
  const { t } = useTranslation('admin')
  const [page, setPage] = useState(1)
  const query = useAdminReviews({ page, pageSize: PAGE_SIZE, status: 'submitted' })
  const reviews = query.data?.items || []
  const columns = [
    {
      key: 'portfolio',
      label: t('portfolio'),
      render: (review) => (
        <span className="font-medium">
          {review.portfolio?.title || review.title || t('untitledPortfolio')}
        </span>
      ),
    },
    {
      key: 'user',
      label: t('owner'),
      render: (review) =>
        review.user?.name || review.owner?.name || review.email || t('unknownUser'),
    },
    {
      key: 'status',
      label: t('statusLabel'),
      render: (review) => <StatusBadge status={review.status || 'submitted'} />,
    },
    {
      key: 'submittedAt',
      label: t('submittedAt'),
      render: (review) =>
        review.submittedAt || review.createdAt
          ? formatDate(review.submittedAt || review.createdAt, { dateStyle: 'medium' })
          : '—',
    },
    {
      key: 'action',
      label: t('actions'),
      render: (review) => (
        <Link
          className="font-semibold text-leaf-700 underline-offset-4 hover:underline"
          to={`/admin/reviews/${encodeURIComponent(review.id || review._id)}`}
          state={{ review }}
        >
          {t('openReview')}
        </Link>
      ),
    },
  ]
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('adminEyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t('reviewsTitle')}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('reviewsDescription')}</p>
      </header>
      <Card title={t('reviewQueue')} description={t('reviewQueueDescription')}>
        {query.isLoading ? (
          <div className="grid gap-3" aria-busy="true">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : query.isError ? (
          <AdminLoadError onRetry={() => query.refetch()} />
        ) : reviews.length === 0 ? (
          <EmptyState title={t('noReviewsTitle')} description={t('noReviewsDescription')} />
        ) : (
          <>
            <div className="hidden md:block">
              <Table
                caption={t('reviewQueue')}
                columns={columns}
                rows={reviews}
                rowKey={(review) => review.id || review._id}
              />
            </div>
            <div className="grid gap-3 md:hidden">
              {reviews.map((review) => (
                <ReviewCard key={review.id || review._id} review={review} t={t} />
              ))}
            </div>
            <div className="mt-5">
              <Pagination
                page={page}
                pageCount={query.data?.pageCount || 1}
                onPageChange={setPage}
                label={t('pagination')}
                previousLabel={t('previous')}
                nextLabel={t('next')}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
