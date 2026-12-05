import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowUpRight, Plus, Star, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Pagination,
  Skeleton,
  useToast,
} from '@/components/ui/index.js'
import {
  useDeletePortfolioItem,
  usePortfolioItems,
  useUpdatePortfolioItem,
} from '@/hooks/usePortfolioData.js'
import { isSafeHttpUrl, normalizeVisibility } from '@/utils/validators/portfolio.js'
import { formatDate } from '@/utils/formatters.js'
import { PortfolioLoadError, VisibilityLabel } from './UserStates.jsx'

const PAGE_SIZE = 8

export default function ProjectsPage() {
  const { t } = useTranslation('user')
  const { showToast } = useToast()
  const [page, setPage] = useState(1)
  const [deleteItem, setDeleteItem] = useState(null)
  const query = usePortfolioItems('projects', { page, pageSize: PAGE_SIZE })
  const updateMutation = useUpdatePortfolioItem('projects')
  const deleteMutation = useDeletePortfolioItem('projects')
  const items = query.data?.items || []

  const toggleVisibility = async (item) => {
    try {
      await updateMutation.mutateAsync({
        id: item.id || item._id,
        payload: { isPublic: !normalizeVisibility(item) },
      })
      showToast({
        title: !normalizeVisibility(item) ? t('visibilityPublic') : t('visibilityPrivate'),
        tone: 'success',
      })
    } catch {
      showToast({ title: t('projectSaveError'), tone: 'error' })
    }
  }
  const remove = async () => {
    try {
      await deleteMutation.mutateAsync(deleteItem.id || deleteItem._id)
      setDeleteItem(null)
      showToast({ title: t('projectDeleted'), tone: 'success' })
    } catch {
      showToast({ title: t('projectDeleteError'), tone: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('projects')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {t('projectsTitle')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('projectsDescription')}</p>
        </div>
        <Button as={Link} to="/app/projects/new">
          <Plus size={17} />
          {t('createProject')}
        </Button>
      </header>
      {query.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={t('projectEmptyTitle')}
          description={t('projectEmptyDescription')}
          action={
            <Button as={Link} to="/app/projects/new">
              <Plus size={16} />
              {t('createProject')}
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => {
              const websiteUrl = isSafeHttpUrl(item.url)
              return (
                <Card
                  key={item.id || item._id}
                  className="flex h-full flex-col overflow-hidden p-0"
                >
                  <div className="flex min-h-28 items-center justify-between gap-3 bg-[#17231b] px-5 py-4 text-white">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-wide text-emerald-100">
                        {item.status === 'completed' ? t('completed') : t('inProgress')}
                      </p>
                      <h2 className="mt-2 break-words text-lg font-semibold">{item.title}</h2>
                    </div>
                    {item.featured && (
                      <Star
                        size={18}
                        className="shrink-0 fill-amber-300 text-amber-300"
                        aria-label={t('featured')}
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-5">
                    {item.summary && (
                      <p className="break-words text-sm font-medium leading-6">{item.summary}</p>
                    )}
                    {item.description && (
                      <p className="line-clamp-4 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                        {item.description}
                      </p>
                    )}
                    {Array.isArray(item.technologies) && (
                      <ul className="flex flex-wrap gap-2">
                        {item.technologies.map((technology) => (
                          <li key={technology}>
                            <Badge>{technology}</Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                      <VisibilityLabel isPublic={normalizeVisibility(item)} />
                      {item.updatedAt && (
                        <time className="text-xs text-muted" dateTime={item.updatedAt}>
                          {formatDate(item.updatedAt, { dateStyle: 'medium' })}
                        </time>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        as={Link}
                        to={`/app/projects/${encodeURIComponent(item.id || item._id)}/edit`}
                        state={{ project: item }}
                        variant="secondary"
                      >
                        {t('edit')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => void toggleVisibility(item)}
                        disabled={updateMutation.isPending}
                      >
                        {normalizeVisibility(item) ? t('hidePublic') : t('showPublic')}
                      </Button>
                      <Button
                        variant="ghost"
                        className="px-3"
                        aria-label={t('delete')}
                        onClick={() => setDeleteItem(item)}
                      >
                        <Trash2 size={16} />
                      </Button>
                      {websiteUrl && (
                        <a
                          className="inline-flex min-h-10 items-center gap-2 px-3 text-sm font-semibold text-leaf-700 underline"
                          href={websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t('website')}
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
          <Pagination
            page={page}
            pageCount={query.data?.pageCount || 1}
            onPageChange={setPage}
            label={t('pagination')}
            previousLabel={t('previous')}
            nextLabel={t('next')}
          />
        </>
      )}
      <ConfirmDialog
        open={Boolean(deleteItem)}
        onClose={() => setDeleteItem(null)}
        onConfirm={remove}
        title={t('confirmDeleteTitle')}
        message={t('confirmDeleteMessage')}
        confirmLabel={deleteMutation.isPending ? t('saving') : t('confirmDelete')}
        cancelLabel={t('cancel')}
        busy={deleteMutation.isPending}
      />
    </div>
  )
}
