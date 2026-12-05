import React from 'react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Button, Card, EmptyState, Skeleton, Textarea, useToast } from '@/components/ui/index.js'
import { useAdminReview, useUpdateAdminReview } from '@/hooks/useAdminData.js'
import { reviewDecisionSchema } from '@/utils/validators/admin.js'
import { AdminLoadError, StatusBadge } from './AdminStates.jsx'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { isSafeHttpUrl } from '@/utils/validators/portfolio.js'

function PreviewField({ label, children }) {
  if (children === undefined || children === null || children === '') return null
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{children}</dd>
    </div>
  )
}

function ListPreview({ title, items = [], t, showIntegrations = false }) {
  if (!Array.isArray(items) || items.length === 0) return null
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.id || item._id || index} className="rounded-xl border border-line p-4">
            <p className="break-words font-medium">
              {item.title || item.name || item.degree || item.role}
            </p>
            {(item.organization || item.company || item.institution) && (
              <p className="mt-1 break-words text-sm text-muted">
                {item.organization || item.company || item.institution}
              </p>
            )}
            {item.description && (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                {item.description}
              </p>
            )}
            {isSafeHttpUrl(item.url) && (
              <a
                className="mt-2 inline-flex items-center gap-1 break-all text-sm text-leaf-700 underline"
                href={isSafeHttpUrl(item.url)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={14} aria-hidden="true" />
                {item.url}
              </a>
            )}
            {showIntegrations && (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                {(() => {
                  const repo = item.githubRepo || item.repository
                  const repoUrl = isSafeHttpUrl(repo?.url || repo?.html_url)
                  return repoUrl ? (
                    <a
                      className="inline-flex items-center gap-1 break-all text-sm text-leaf-700 underline"
                      href={repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      {repo.fullName || repo.name || t('githubRepository')}
                    </a>
                  ) : null
                })()}
                {(Array.isArray(item.deployments) ? item.deployments : []).map(
                  (deployment, deploymentIndex) => {
                    const deploymentUrl = isSafeHttpUrl(deployment.url)
                    if (!deploymentUrl) return null
                    return (
                      <a
                        key={deployment.id || deployment._id || deploymentIndex}
                        className="inline-flex items-center gap-1 break-all text-sm text-leaf-700 underline"
                        href={deploymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        {t('deploymentLink', {
                          environment: t(`environment.${deployment.environment}`, {
                            defaultValue: deployment.environment,
                          }),
                        })}
                      </a>
                    )
                  },
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function PortfolioPreview({ review, t }) {
  const portfolio = review.portfolio || review.submission || review
  const profile = portfolio.profile || review.profile || {}
  const skills = portfolio.skills || []
  const socials = portfolio.socialLinks || portfolio.socials || []
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-[#17231b] p-6 text-white sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-200">
          {t('readOnlyPreview')}
        </p>
        <h2 className="mt-3 break-words font-display text-3xl font-bold">
          {profile.name || review.user?.name || review.owner?.name || t('unknownUser')}
        </h2>
        {portfolio.title && (
          <p className="mt-2 break-words text-lg text-emerald-100">{portfolio.title}</p>
        )}
        {profile.headline && (
          <p className="mt-2 break-words text-sm text-emerald-100">{profile.headline}</p>
        )}
        {profile.bio && (
          <p className="mt-5 max-w-3xl whitespace-pre-wrap break-words text-sm leading-7 text-white/80">
            {profile.bio}
          </p>
        )}
      </section>
      <dl className="grid gap-4 rounded-2xl border border-line p-5 sm:grid-cols-2">
        <PreviewField label={t('location')}>{profile.location}</PreviewField>
        <PreviewField label={t('publicEmail')}>{profile.email}</PreviewField>
        <PreviewField label={t('website')}>{profile.website}</PreviewField>
      </dl>
      {skills.length > 0 && (
        <section>
          <h3 className="font-semibold">{t('skills')}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {skills.map((skill, index) => (
              <li
                key={skill.id || skill._id || index}
                className="rounded-full bg-canvas px-3 py-1.5 text-sm"
              >
                {typeof skill === 'string' ? skill : skill.name}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ListPreview title={t('projects')} items={portfolio.projects} t={t} showIntegrations />
      <ListPreview title={t('experience')} items={portfolio.experience} />
      <ListPreview title={t('education')} items={portfolio.education} />
      <ListPreview title={t('certificates')} items={portfolio.certificates} />
      {socials.length > 0 && (
        <section>
          <h3 className="font-semibold">{t('socialLinks')}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {socials.map((social, index) => {
              const url = typeof social === 'string' ? social : social.url
              const label =
                typeof social === 'string' ? social : social.label || social.platform || url
              const safeUrl = isSafeHttpUrl(url)
              return safeUrl ? (
                <li key={social.id || index}>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-sm text-leaf-700 underline"
                  >
                    {label}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </li>
              ) : null
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

export default function ReviewDetailPage() {
  const { t } = useTranslation('admin')
  const { id } = useParams()
  const location = useLocation()
  const { showToast } = useToast()
  const [decisionError, setDecisionError] = useState('')
  const [decisionStatus, setDecisionStatus] = useState(null)
  const routeReview = location.state?.review
  const query = useAdminReview(id)
  const review =
    query.data || (String(routeReview?.id || routeReview?._id) === String(id) ? routeReview : null)
  const mutation = useUpdateAdminReview()
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(reviewDecisionSchema), defaultValues: { feedback: '' } })
  const feedback = watch('feedback')
  useUnsavedChangesWarning(Boolean(feedback?.trim()) && !decisionStatus, t('discardChangesConfirm'))

  const decide = async (status) => {
    if (status === 'rejected') {
      const parsed = reviewDecisionSchema.safeParse({ feedback })
      if (!parsed.success || !parsed.data.feedback.trim()) {
        setError('feedback', { message: t('feedbackRequired') })
        return
      }
    }
    setDecisionError('')
    try {
      await mutation.mutateAsync({ id, payload: { status, feedback: feedback?.trim() || '' } })
      setDecisionStatus(status)
      showToast({
        title: t(status === 'approved' ? 'reviewApproved' : 'reviewRejected'),
        tone: 'success',
      })
    } catch {
      setDecisionError(t('requestFailed'))
    }
  }
  const decided =
    decisionStatus ||
    (review &&
      !['submitted', 'pending', 'in_review'].includes(
        String(review.status || 'submitted').toLowerCase(),
      ))

  if (query.isLoading && !review)
    return (
      <div className="grid gap-4" aria-busy="true">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    )
  if (query.isError && !review) return <AdminLoadError onRetry={() => query.refetch()} />
  if (!review)
    return (
      <EmptyState
        title={t('reviewNotFound')}
        description={t('reviewNotFoundDescription')}
        action={
          <Button as={Link} to="/admin/reviews" variant="secondary">
            <ArrowLeft size={16} />
            {t('backToQueue')}
          </Button>
        }
      />
    )

  return (
    <div className="space-y-6">
      <Link
        to="/admin/reviews"
        onClick={(event) => {
          if (feedback?.trim() && !decisionStatus && !window.confirm(t('discardChangesConfirm')))
            event.preventDefault()
        }}
        className="inline-flex items-center gap-2 text-sm font-semibold text-leaf-700 underline-offset-4 hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t('backToQueue')}
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('reviewDetailEyebrow')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {review.portfolio?.title || review.title || t('reviewDetailTitle')}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {review.user?.name || review.owner?.name || review.email || t('unknownUser')}
          </p>
        </div>
        <StatusBadge status={decisionStatus || review.status || 'submitted'} />
      </header>
      <Card title={t('portfolioPreviewTitle')} description={t('portfolioPreviewDescription')}>
        <PortfolioPreview review={review} t={t} />
      </Card>
      {decided ? (
        <Card title={t('reviewComplete')}>
          <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
            {review.feedback || t('noReviewFeedback')}
          </p>
        </Card>
      ) : (
        <Card title={t('decisionTitle')} description={t('decisionDescription')}>
          <form onSubmit={(event) => event.preventDefault()} className="grid gap-4">
            <Textarea
              label={t('feedbackLabel')}
              hint={t('feedbackHint')}
              error={errors.feedback?.message}
              maxLength={2000}
              {...register('feedback')}
            />
            {decisionError && (
              <p role="alert" className="text-sm text-red-700">
                {decisionError}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="danger"
                onClick={() => void handleSubmit(() => decide('rejected'))()}
                disabled={mutation.isPending || isSubmitting}
              >
                {mutation.isPending ? t('saving') : t('reject')}
              </Button>
              <Button
                onClick={() => void decide('approved')}
                disabled={mutation.isPending || isSubmitting}
              >
                {mutation.isPending ? t('saving') : t('approve')}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  )
}
