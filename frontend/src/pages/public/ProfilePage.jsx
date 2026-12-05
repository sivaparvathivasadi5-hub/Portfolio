import React from 'react'
import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button, Card, Skeleton } from '@/components/ui/index.js'
import { useToast } from '@/context/ToastContext.jsx'
import { usePublicPortfolio } from '@/hooks/usePublicPortfolio.js'
import { useSeoMetadata } from '@/hooks/useSeoMetadata.js'
import { isPortfolioNotFoundError } from '@/utils/publicPortfolio.js'
import { getDocumentAccessUrl } from '@/services/documents.js'
import { isSafeHttpUrl } from '@/utils/validators/portfolio.js'
import PortfolioRenderer from '@/components/portfolio/PortfolioRenderer.jsx'

function PublicNotFound() {
  const { t } = useTranslation('public')
  return (
    <main className="mx-auto max-w-2xl px-5 py-24">
      <Card title={t('notFoundTitle')} description={t('notFoundDescription')} />
    </main>
  )
}

export default function ProfilePage() {
  const { slug } = useParams()
  const { t } = useTranslation(['public', 'errors'])
  const { showToast } = useToast()
  const query = usePublicPortfolio(slug)
  const portfolio = query.data
  const profile = portfolio?.profile || {}
  const title = profile.name
    ? `${profile.name} — ${profile.headline || t('portfolioLabel', { ns: 'public' })}`
    : ''
  const description = profile.bio?.slice(0, 200) || profile.headline || ''
  const url =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : ''
  const person = useMemo(
    () => ({
      name: profile.name,
      jobTitle: profile.headline,
      description,
      url,
      image: profile.avatarUrl || undefined,
      sameAs: (portfolio?.socialLinks || []).map((item) => isSafeHttpUrl(item.url)).filter(Boolean),
    }),
    [profile.name, profile.headline, profile.avatarUrl, description, url, portfolio?.socialLinks],
  )
  useSeoMetadata({ title, description, url, image: profile.avatarUrl, person })
  if (query.isLoading)
    return (
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-10" aria-busy="true">
        <Skeleton className="h-14 w-1/2" />
        <Skeleton className="h-72" />
        <Skeleton className="h-56" />
      </main>
    )
  if (query.isError) {
    if (isPortfolioNotFoundError(query.error)) return <PublicNotFound />
    return (
      <main className="mx-auto max-w-2xl px-5 py-24">
        <Card title={t('loadError')} description={t('loadErrorDescription')}>
          <Button className="mt-4" onClick={() => void query.refetch()}>
            {t('retry', { ns: 'errors' })}
          </Button>
        </Card>
      </main>
    )
  }
  if (!portfolio || query.data.hidden || (!profile.name && !profile.headline))
    return <PublicNotFound />
  async function downloadResume() {
    const resume = profile.resume
    const id = resume?.id || resume?._id || resume?.documentId
    try {
      if (!id) throw new Error('PUBLIC_RESUME_ID_MISSING')
      const result = await getDocumentAccessUrl(id)
      const href = isSafeHttpUrl(result?.url || result?.accessUrl || result?.signedUrl)
      if (!href) throw new Error('PUBLIC_RESUME_URL_MISSING')
      window.open(href, '_blank', 'noopener,noreferrer')
    } catch {
      showToast({ title: t('resumeDownloadError'), tone: 'error' })
    }
  }
  const publicPortfolio = {
    ...portfolio,
    profile: { ...profile, slug: profile.slug || slug },
    projects: portfolio.projects.filter((project) => project.featured === true),
  }
  return (
    <PortfolioRenderer
      portfolio={publicPortfolio}
      publicUrl={url}
      onResumeDownload={downloadResume}
    />
  )
}
