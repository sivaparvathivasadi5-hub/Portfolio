import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ExternalLink } from 'lucide-react'
import { Button, Card, Input, Skeleton, Textarea, useToast } from '@/components/ui/index.js'
import { useMyProfile, useSlugAvailability, useUpdateMyProfile } from '@/hooks/usePortfolioData.js'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { normalizeVisibility, profileSchema } from '@/utils/validators/portfolio.js'
import ImageCropUpload from '@/components/documents/ImageCropUpload.jsx'
import { getDocumentId } from '@/utils/documents.js'
import { PortfolioLoadError } from './UserStates.jsx'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export default function ProfilePage() {
  const { t } = useTranslation('user')
  const { showToast } = useToast()
  const query = useMyProfile()
  const profile = query.data?.profile || query.data?.user || query.data || {}
  const mutation = useUpdateMyProfile()
  const [slugValue, setSlugValue] = useState('')
  const [debouncedSlug, setDebouncedSlug] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      headline: profile.headline || '',
      bio: profile.bio || '',
      location: profile.location || '',
      slug: profile.slug || '',
      isPublic: profile.isPublic === true || normalizeVisibility(profile),
      contactFormPublic: profile.contactFormPublic === true,
      avatarDocumentId:
        profile.avatarDocumentId || profile.avatarDocument?.id || profile.avatarDocument?._id || '',
    },
  })
  const slug = watch('slug')
  const isPublic = watch('isPublic')
  const slugChanged = slug !== (profile.slug || '')
  const slugQuery = useSlugAvailability(
    debouncedSlug,
    slugChanged && slugPattern.test(debouncedSlug),
  )
  useUnsavedChangesWarning(isDirty, t('discardChangesConfirm'))

  useEffect(() => {
    setSlugValue(slug || '')
    const timer = window.setTimeout(() => setDebouncedSlug((slug || '').trim()), 400)
    return () => window.clearTimeout(timer)
  }, [slug])

  const slugAvailable = useMemo(() => {
    if (!slugChanged) return true
    if (slugQuery.data?.available !== undefined) return Boolean(slugQuery.data.available)
    if (slugQuery.data?.isAvailable !== undefined) return Boolean(slugQuery.data.isAvailable)
    return undefined
  }, [slugChanged, slugQuery.data])

  const save = async (values) => {
    try {
      await mutation.mutateAsync(values)
      showToast({ title: t('profileSaved'), tone: 'success' })
    } catch (error) {
      for (const key of ['headline', 'bio', 'location', 'slug']) {
        if (error.fieldErrors?.[key])
          setError(key, {
            message:
              key === 'slug' && error.status === 409 ? t('slugTaken') : t('serverFieldError'),
          })
      }
      if (error.status === 409) setError('slug', { message: t('slugTaken') })
      else showToast({ title: t('profileSaveError'), tone: 'error' })
    }
  }

  if (query.isLoading)
    return (
      <div className="grid gap-4" aria-busy="true">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  if (query.isError) return <PortfolioLoadError onRetry={() => query.refetch()} />

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">{t('profile')}</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t('profileTitle')}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">{t('profileDescription')}</p>
      </header>
      <Card>
        <form className="grid gap-5" onSubmit={handleSubmit(save)} noValidate>
          <input type="hidden" {...register('avatarDocumentId')} />
          <Input
            label={t('headline')}
            maxLength={120}
            {...register('headline')}
            error={errors.headline?.message}
          />
          <Textarea
            label={t('bio')}
            rows={6}
            maxLength={3000}
            {...register('bio')}
            error={errors.bio?.message}
          />
          <Input
            label={t('location')}
            maxLength={120}
            {...register('location')}
            error={errors.location?.message}
          />
          <div>
            <Input
              label={t('slug')}
              autoComplete="off"
              maxLength={40}
              value={slugValue}
              onChange={(event) => {
                const value = event.target.value.toLowerCase().replace(/\s+/g, '-')
                setSlugValue(value)
                setValue('slug', value, { shouldDirty: true, shouldValidate: true })
              }}
              error={errors.slug?.message}
              hint={t('slugHint')}
            />
            {slugChanged && slugPattern.test(debouncedSlug) && (
              <p className="mt-2 text-xs text-muted" aria-live="polite">
                {slugQuery.isFetching
                  ? t('slugChecking')
                  : slugQuery.isError
                    ? t('slugCheckUnavailable')
                    : slugAvailable === true
                      ? t('slugAvailable')
                      : slugAvailable === false
                        ? t('slugTaken')
                        : t('slugChecking')}
              </p>
            )}
          </div>
          <label className="flex items-start gap-3 rounded-xl border border-line p-4 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-leaf-700"
              checked={Boolean(isPublic)}
              onChange={(event) =>
                setValue('isPublic', event.target.checked, { shouldDirty: true })
              }
            />
            <span>
              <span className="block font-medium">{t('publicProfile')}</span>
              <span className="mt-1 block text-xs leading-5 text-muted">{t('visibilityHint')}</span>
            </span>
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-line p-4 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-leaf-700"
              {...register('contactFormPublic')}
            />
            <span>
              <span className="block font-medium">{t('contactFormPublic')}</span>
              <span className="mt-1 block text-xs leading-5 text-muted">
                {t('contactFormPublicHint')}
              </span>
            </span>
          </label>
          <p className="text-xs text-muted">{t('profileStatusHint')}</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {profile.slug &&
              (profile.portfolioStatus === 'published' &&
              (profile.isPublic === true || profile.visibility === 'public') ? (
                <Link
                  className="inline-flex items-center gap-2 text-sm font-medium text-leaf-700 underline"
                  to={`/u/${encodeURIComponent(profile.slug)}`}
                >
                  <ExternalLink size={15} aria-hidden="true" />
                  {profile.slug}
                </Link>
              ) : (
                <p className="text-sm text-muted">{profile.slug}</p>
              ))}
            <Button
              type="submit"
              disabled={
                isSubmitting || mutation.isPending || (slugChanged && slugAvailable === false)
              }
            >
              {mutation.isPending ? t('saving') : t('save')}
            </Button>
          </div>
        </form>
      </Card>
      <Card title={t('avatarTitle')} description={t('avatarPlaceholder')}>
        <ImageCropUpload
          type="avatar"
          documentId={profile.avatarDocumentId || getDocumentId(profile.avatarDocument)}
          label={t('chooseAvatar')}
          hint={t('avatarCropHint')}
          onUploaded={(document) =>
            setValue('avatarDocumentId', getDocumentId(document) || '', { shouldDirty: true })
          }
        />
      </Card>
    </div>
  )
}
