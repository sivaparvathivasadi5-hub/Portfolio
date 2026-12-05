import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Monitor, Smartphone } from 'lucide-react'
import { Button, Card, ConfirmDialog, Skeleton } from '@/components/ui/index.js'
import { useToast } from '@/context/ToastContext.jsx'
import { usePortfolioPreview } from '@/hooks/usePortfolioPreview.js'
import { submitPortfolioForReview, unpublishPortfolio } from '@/services/publicPortfolio.js'
import {
  canSubmitPortfolio,
  filterPublicPortfolio,
  getChecklist,
  getReviewTimeline,
  getReviewStatus,
  isPublicResume,
  isPortfolioPublished,
} from '@/utils/publicPortfolio.js'
import PortfolioRenderer from '@/components/portfolio/PortfolioRenderer.jsx'
import PortfolioShareCard from '@/components/portfolio/PortfolioShareCard.jsx'

export default function PortfolioPreviewPage() {
  const { t } = useTranslation(['user', 'errors', 'public'])
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const query = usePortfolioPreview()
  const [viewport, setViewport] = useState('desktop')
  const [confirm, setConfirm] = useState('')
  const submit = useMutation({
    mutationFn: submitPortfolioForReview,
    onSuccess: () => {
      void queryClient.invalidateQueries()
      setConfirm('')
      showToast({ title: t('submitSuccess'), tone: 'success' })
    },
    onError: () => showToast({ title: t('submitError'), tone: 'error' }),
  })
  const unpublish = useMutation({
    mutationFn: unpublishPortfolio,
    onSuccess: () => {
      void queryClient.invalidateQueries()
      setConfirm('')
      showToast({ title: t('unpublishSuccess'), tone: 'success' })
    },
    onError: () => showToast({ title: t('submitError'), tone: 'error' }),
  })
  const data = query.data
  const portfolio = useMemo(
    () => (data ? filterPublicPortfolio({ ...data.collections, profile: data.profile }) : null),
    [data],
  )
  if (query.isLoading)
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-96" />
        <Skeleton className="h-48" />
      </div>
    )
  if (query.isError)
    return (
      <Card title={t('previewError')}>
        <p className="text-sm text-muted">{t('previewErrorDescription')}</p>
        <Button className="mt-4" onClick={() => void query.refetch()}>
          {t('retry')}
        </Button>
      </Card>
    )
  const { profile, collections } = data
  const status = getReviewStatus(profile)
  const checks = getChecklist(profile, collections)
  const isPublished = isPortfolioPublished(profile)
  const shareUrl = profile.slug
    ? `${window.location.origin}/u/${encodeURIComponent(profile.slug)}`
    : ''
  const resume =
    profile.resume ||
    profile.resumeDocument ||
    (profile.resumeDocumentId
      ? {
          id: profile.resumeDocumentId,
          isPublic: profile.resumeIsPublic === true,
          scanStatus: profile.resumeScanStatus,
        }
      : null)
  const hiddenCount =
    Object.values(collections).reduce(
      (sum, items) =>
        sum + items.filter((item) => item.isPublic !== true && item.visibility !== 'public').length,
      0,
    ) +
    (profile.isPublic !== true && profile.visibility !== 'public' ? 1 : 0) +
    (Boolean(resume || profile.resumeUrl || profile.resumeFile) && !isPublicResume(resume)
      ? 1
      : 0) +
    (profile.contactEmail && profile.contactEmailPublic !== true ? 1 : 0)
  const feedback =
    profile.latestReviewerFeedback ||
    profile.reviewerFeedback ||
    profile.latestReview?.feedback ||
    profile.reviewFeedback
  const checklistLabels = ['profile', 'skills', 'projects', 'socialLinks', 'resume']
  const timeline = getReviewTimeline(profile)
  const allowedSubmit =
    ['draft', 'rejected'].includes(status) && canSubmitPortfolio(profile, collections)
  const publicPortfolio = {
    ...portfolio,
    projects: portfolio.projects.filter((project) => project.featured === true),
  }
  return (
    <div className="space-y-7">
      <header className="portfolio-preview-controls flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('previewEyebrow')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold">{t('previewTitle')}</h1>
          <p className="mt-2 text-sm text-muted">{t('previewDescription')}</p>
        </div>
        <div className="flex gap-2" role="group" aria-label={t('previewViewport')}>
          <Button
            variant={viewport === 'desktop' ? 'primary' : 'secondary'}
            onClick={() => setViewport('desktop')}
            aria-pressed={viewport === 'desktop'}
          >
            <Monitor size={16} aria-hidden="true" />
            {t('desktop')}
          </Button>
          <Button
            variant={viewport === 'mobile' ? 'primary' : 'secondary'}
            onClick={() => setViewport('mobile')}
            aria-pressed={viewport === 'mobile'}
          >
            <Smartphone size={16} aria-hidden="true" />
            {t('mobile')}
          </Button>
        </div>
      </header>
      {hiddenCount > 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-50"
        >
          <AlertTriangle className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
          <p>{t('hiddenItemsWarning', { count: hiddenCount })}</p>
        </div>
      )}
      <Card title={t('reviewTimeline')}>
        <ol className="grid gap-3 sm:grid-cols-4">
          {timeline.map(({ status: step, state }) => (
            <li
              key={step}
              aria-current={state === 'current' ? 'step' : undefined}
              className={`rounded-xl border p-3 text-sm capitalize ${
                state === 'current'
                  ? 'border-leaf-600 bg-leaf-50 font-semibold dark:bg-[#2b3b2d]'
                  : state === 'complete'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'
                    : 'border-line text-muted'
              }`}
            >
              {t(`status.${step}`)}
              <span className="sr-only">{t(`timelineState.${state}`)}</span>
            </li>
          ))}
        </ol>
        {feedback && (
          <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950">
            <h2 className="text-sm font-semibold">{t('latestFeedback')}</h2>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm">{feedback}</p>
          </div>
        )}
      </Card>
      {['draft', 'rejected'].includes(status) && (
        <Card title={t('submitChecklistTitle')} description={t('submitChecklistDescription')}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {checklistLabels.map((key, index) => (
              <li key={key} className="flex items-center gap-2 text-sm">
                <span
                  aria-hidden="true"
                  className={checks[index] ? 'text-emerald-700' : 'text-muted'}
                >
                  {checks[index] ? '✓' : '○'}
                </span>
                {t(key)}
                <span className="sr-only">
                  {checks[index] ? t('checkReady') : t('checkMissing')}
                </span>
              </li>
            ))}
          </ul>
          <Button
            className="mt-5"
            disabled={!allowedSubmit || submit.isPending}
            onClick={() => setConfirm('submit')}
          >
            {submit.isPending
              ? t('submitting')
              : status === 'rejected'
                ? t('resubmit')
                : t('submitForReview')}
          </Button>
          {!canSubmitPortfolio(profile, collections) && (
            <p className="mt-3 text-sm text-muted">{t('minimumCompleteness')}</p>
          )}
        </Card>
      )}
      {isPublished && (
        <>
          <PortfolioShareCard url={shareUrl} published={isPublished} />
          <Card title={t('unpublishTitle')} description={t('unpublishDescription')}>
            <Button
              variant="danger"
              disabled={unpublish.isPending}
              onClick={() => setConfirm('unpublish')}
            >
              {t('unpublish')}
            </Button>
          </Card>
        </>
      )}
      <div
        className={`mx-auto overflow-hidden rounded-[2rem] border border-line bg-canvas shadow-soft transition-[max-width] duration-300 motion-reduce:transition-none ${viewport === 'mobile' ? 'max-w-[390px]' : 'max-w-full'}`}
      >
        <PortfolioRenderer portfolio={publicPortfolio} publicUrl={shareUrl} preview />
      </div>
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm('')}
        onConfirm={() => (confirm === 'submit' ? submit.mutate() : unpublish.mutate())}
        busy={submit.isPending || unpublish.isPending}
        title={confirm === 'submit' ? t('submitConfirmTitle') : t('unpublishConfirmTitle')}
        message={confirm === 'submit' ? t('submitConfirmMessage') : t('unpublishConfirmMessage')}
        confirmLabel={confirm === 'submit' ? t('submitForReview') : t('unpublish')}
        cancelLabel={t('cancel')}
      />
    </div>
  )
}
