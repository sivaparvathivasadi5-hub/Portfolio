import { isSafeHttpUrl, normalizeVisibility } from './validators/portfolio.js'

export const PUBLIC_COLLECTIONS = [
  'skills',
  'projects',
  'experience',
  'education',
  'certificates',
  'socialLinks',
]

export function isPublicResume(resume) {
  const scanStatus = String(resume?.scanStatus || resume?.status || '').toLowerCase()
  return Boolean(
    resume &&
    (resume.id || resume._id || resume.documentId) &&
    normalizeVisibility(resume) &&
    ['clean', 'complete'].includes(scanStatus),
  )
}

export function isPortfolioPublished(portfolio) {
  const nestedProfile = portfolio?.profile || portfolio?.user
  const profile = nestedProfile || {}
  const statuses = [
    portfolio?.portfolioStatus,
    portfolio?.status,
    profile.portfolioStatus,
    profile.status,
  ]
    .filter(Boolean)
    .map((status) => String(status).toLowerCase())
  const reviewStatus = String(
    portfolio?.reviewStatus ||
      portfolio?.review?.status ||
      profile.reviewStatus ||
      profile.review?.status ||
      '',
  ).toLowerCase()
  const rejected = statuses.includes('rejected') || reviewStatus === 'rejected'
  const published =
    !rejected &&
    (statuses.includes('published') || portfolio?.published === true || profile.published === true)
  const approved =
    !rejected &&
    (reviewStatus
      ? reviewStatus === 'approved'
      : portfolio?.approved === true || profile.approved === true)
  const hasProfileVisibility =
    nestedProfile && (profile.isPublic !== undefined || profile.visibility !== undefined)
  const isPublic = hasProfileVisibility
    ? normalizeVisibility(profile)
    : portfolio?.isPublic === true || portfolio?.visibility === 'public'
  return Boolean(published && approved && isPublic)
}

export function isPortfolioNotFoundError(error) {
  return [401, 403, 404].includes(error?.status)
}

export function filterPublicPortfolio(data) {
  const profile = data?.profile || data?.user || data || {}
  const profilePublic = normalizeVisibility(profile)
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
  const publicResume = isPublicResume(resume)
  const sections = {}
  for (const name of PUBLIC_COLLECTIONS) {
    const values = data?.[name] || (name === 'socialLinks' ? data?.socials : null) || []
    sections[name] = Array.isArray(values) ? values.filter(normalizeVisibility) : []
    if (data?.visibility?.[name] === false || data?.[`${name}Public`] === false) sections[name] = []
  }
  return {
    profile: profilePublic
      ? {
          name: profile.name || profile.fullName || '',
          headline: profile.headline || '',
          bio: profile.bio || '',
          location: profile.location || '',
          avatarUrl: isSafeHttpUrl(profile.avatarUrl || profile.avatar?.url),
          contactEmail: profile.contactEmailPublic === true ? profile.contactEmail || '' : '',
          slug: profile.slug || '',
          contactFormPublic: profile.contactFormPublic === true,
          ...(typeof profile.contactDeliveryAvailable === 'boolean'
            ? { contactDeliveryAvailable: profile.contactDeliveryAvailable }
            : {}),
          resume: publicResume
            ? {
                id: resume.id || resume._id || resume.documentId,
                isPublic: true,
                visibility: 'public',
                scanStatus: resume.scanStatus || resume.status,
              }
            : null,
        }
      : {},
    ...sections,
  }
}

export function getReviewStatus(profile = {}) {
  const statuses = [
    profile.portfolioStatus,
    profile.status,
    profile.reviewStatus,
    profile.review?.status,
  ]
    .filter(Boolean)
    .map((status) => String(status).toLowerCase())
  if (statuses.includes('rejected')) return 'rejected'
  if (statuses.includes('published')) return 'published'
  if (statuses.includes('approved')) return 'approved'
  if (
    statuses.some((status) =>
      ['submitted', 'pending', 'in_review', 'under_review'].includes(status),
    )
  )
    return 'submitted'
  return statuses.find((status) => status === 'draft') || statuses[0] || 'draft'
}

export function getReviewTimeline(profile = {}) {
  const currentStatus = getReviewStatus(profile)
  const currentIndex =
    currentStatus === 'submitted'
      ? 1
      : ['approved', 'rejected'].includes(currentStatus)
        ? 2
        : currentStatus === 'published'
          ? 3
          : 0
  return [
    'draft',
    'submitted',
    currentStatus === 'rejected' ? 'rejected' : 'approved',
    'published',
  ].map((status, index) => ({
    status,
    state: index < currentIndex ? 'complete' : index === currentIndex ? 'current' : 'upcoming',
  }))
}

export function getChecklist(profile, collections) {
  const resume =
    profile.resume ||
    profile.resumeDocument ||
    profile.resumeDocumentId ||
    profile.resumeUrl ||
    profile.resumeFile
  return [
    Boolean(profile.headline && profile.bio && profile.slug),
    (collections.skills || []).length > 0,
    (collections.projects || []).length > 0,
    (collections.socialLinks || []).length > 0,
    Boolean(resume),
  ]
}

export function canSubmitPortfolio(profile, collections) {
  return getChecklist(profile, collections).filter(Boolean).length >= 4
}
