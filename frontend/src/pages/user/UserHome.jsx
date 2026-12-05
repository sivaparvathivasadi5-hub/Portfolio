import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  Link2,
  UserRound,
  Wrench,
} from 'lucide-react'
import { Button, Card, Skeleton } from '@/components/ui/index.js'
import { useMyProfile, usePortfolioItems } from '@/hooks/usePortfolioData.js'
import { formatNumber } from '@/utils/formatters.js'
import { PortfolioLoadError, PortfolioStatus, VisibilityLabel } from './UserStates.jsx'

const paths = {
  profile: '/app/profile',
  skills: '/app/skills',
  projects: '/app/projects',
  socialLinks: '/app/social-links',
  education: '/app/education',
  experience: '/app/experience',
}

function CompletenessRing({ percent, label }) {
  const circumference = 2 * Math.PI * 48
  return (
    <div
      role="img"
      aria-label={label}
      className="relative grid size-32 shrink-0 place-items-center"
    >
      <svg viewBox="0 0 120 120" className="size-32 -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          className="text-line"
        />
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className="text-leaf-600 transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none"
        />
      </svg>
      <span className="absolute font-display text-2xl font-bold tabular-nums">{percent}%</span>
    </div>
  )
}

export default function UserHome() {
  const { t } = useTranslation('user')
  const profileQuery = useMyProfile()
  const skillsQuery = usePortfolioItems('skills', { page: 1, pageSize: 1 })
  const projectsQuery = usePortfolioItems('projects', { page: 1, pageSize: 1 })
  const linksQuery = usePortfolioItems('socialLinks', { page: 1, pageSize: 1 })
  const educationQuery = usePortfolioItems('education', { page: 1, pageSize: 1 })
  const experienceQuery = usePortfolioItems('experience', { page: 1, pageSize: 1 })
  const isLoading = [
    profileQuery,
    skillsQuery,
    projectsQuery,
    linksQuery,
    educationQuery,
    experienceQuery,
  ].some((query) => query.isLoading)
  const isError = [
    profileQuery,
    skillsQuery,
    projectsQuery,
    linksQuery,
    educationQuery,
    experienceQuery,
  ].some((query) => query.isError)
  const retry = () =>
    [profileQuery, skillsQuery, projectsQuery, linksQuery, educationQuery, experienceQuery].forEach(
      (query) => void query.refetch(),
    )
  const profile = profileQuery.data?.profile || profileQuery.data?.user || profileQuery.data || {}
  const skills = skillsQuery.data?.total ?? skillsQuery.data?.items?.length ?? 0
  const projects = projectsQuery.data?.total ?? projectsQuery.data?.items?.length ?? 0
  const links = linksQuery.data?.total ?? linksQuery.data?.items?.length ?? 0
  const resumeReady = Boolean(profile.resume || profile.resumeUrl || profile.resumeFile)
  const checklist = [
    {
      key: 'profile',
      ready: Boolean(profile.headline && profile.bio && profile.slug),
      to: paths.profile,
      Icon: UserRound,
    },
    { key: 'skills', ready: Number(skills) > 0, to: paths.skills, Icon: Wrench },
    { key: 'projects', ready: Number(projects) > 0, to: paths.projects, Icon: BriefcaseBusiness },
    { key: 'socialLinks', ready: Number(links) > 0, to: paths.socialLinks, Icon: Link2 },
    { key: 'resume', ready: resumeReady, to: paths.profile, Icon: GraduationCap },
  ]
  const readyCount = checklist.filter((item) => item.ready).length
  const percent = Math.round((readyCount / checklist.length) * 100)
  const reviewFeedback =
    profile.latestReviewerFeedback ||
    profile.reviewerFeedback ||
    profile.latestReview?.feedback ||
    profile.reviewFeedback
  const status = profile.portfolioStatus || profile.status || 'draft'
  const statusNormalized = String(status).toLowerCase()
  const showPublished =
    statusNormalized === 'published' &&
    profile.slug &&
    (profile.isPublic === true || profile.visibility === 'public')
  const quickActions = [
    { key: 'editProfile', to: paths.profile, Icon: UserRound },
    { key: 'manageSkills', to: paths.skills, Icon: Wrench },
    { key: 'addProject', to: '/app/projects/new', Icon: BriefcaseBusiness },
    { key: 'manageSocialLinks', to: paths.socialLinks, Icon: Link2 },
    { key: 'manageEducation', to: paths.education, Icon: GraduationCap },
    { key: 'manageExperience', to: paths.experience, Icon: BriefcaseBusiness },
  ]

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('dashboardEyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {t('dashboardTitle')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('dashboardDescription')}</p>
      </header>
      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : isError ? (
        <PortfolioLoadError onRetry={retry} />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
            <Card className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
              <CompletenessRing
                percent={percent}
                label={`${t('profileCompleteness')}: ${percent}%`}
              />
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <h2 className="text-lg font-semibold">{t('profileCompleteness')}</h2>
                <p className="mt-1 text-sm text-muted">
                  {t('completedTasks', {
                    done: formatNumber(readyCount),
                    total: formatNumber(checklist.length),
                  })}
                </p>
                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {checklist.map(({ key, ready, to, Icon }) => (
                    <li key={key}>
                      <Link
                        to={to}
                        className="flex min-h-11 items-center gap-2 rounded-xl px-2 py-2 text-sm hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600"
                      >
                        {React.createElement(Icon, {
                          size: 16,
                          className: 'shrink-0 text-muted',
                          'aria-hidden': true,
                        })}
                        <span className="min-w-0 flex-1 text-left">{t(key)}</span>
                        <span className={ready ? 'text-emerald-700' : 'text-muted'}>
                          {ready ? t('complete') : t('needsAttention')}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-5 text-muted">{t('resumePlaceholder')}</p>
              </div>
            </Card>
            <Card title={t('portfolioStatus')}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <PortfolioStatus status={status} />
                <VisibilityLabel
                  isPublic={profile.isPublic === true || profile.visibility === 'public'}
                />
              </div>
              {reviewFeedback ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-100">
                    {t('latestFeedback')}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-amber-950 dark:text-amber-50">
                    {reviewFeedback}
                  </p>
                </div>
              ) : (
                <p className="mt-5 text-sm leading-6 text-muted">{t('noFeedback')}</p>
              )}
              {showPublished && (
                <Link
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-leaf-700 underline"
                  to={`/u/${encodeURIComponent(profile.slug)}`}
                >
                  {t('openPublicPortfolio')}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </Card>
          </div>
          <section>
            <h2 className="mb-4 text-lg font-semibold">{t('quickActions')}</h2>
            <Link
              to="/app/preview"
              className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-leaf-700 px-4 py-2 text-sm font-semibold text-white hover:bg-leaf-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-600"
            >
              {t('previewTitle')}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {quickActions.map(({ key, to, Icon }) => (
                <li key={key}>
                  <Link
                    to={to}
                    className="group flex min-h-20 items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-[#202923]"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]">
                      {React.createElement(Icon, { size: 19, 'aria-hidden': true })}
                    </span>
                    <span className="flex-1 font-semibold">{t(key)}</span>
                    <ArrowRight
                      size={17}
                      className="text-muted transition group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
