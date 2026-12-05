import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Github, RefreshCw, Search } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Skeleton,
  useToast,
} from '@/components/ui/index.js'
import { usePortfolioItems } from '@/hooks/usePortfolioData.js'
import {
  useAttachRepository,
  useGitHubProfile,
  useGitHubRepositories,
  useSyncGitHub,
} from '@/hooks/useGitHubIntegration.js'
import { isSafeHttpUrl } from '@/utils/validators/portfolio.js'
import { formatDate, formatNumber } from '@/utils/formatters.js'

const accountSchema = z.object({ account: z.string().trim().min(1).max(200) })

function parseUsername(value) {
  const trimmed = value.trim()
  if (/^[a-z\d-]{1,39}$/i.test(trimmed)) return trimmed
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:' || !['github.com', 'www.github.com'].includes(url.hostname))
      return null
    return url.pathname.split('/').filter(Boolean)[0] || null
  } catch {
    return null
  }
}

function repositoryUrl(repository) {
  const candidate =
    repository.html_url ||
    repository.public_url ||
    (repository.full_name ? `https://github.com/${repository.full_name}` : '')
  return isSafeHttpUrl(candidate)
}

function friendlyErrorKey(error) {
  if (error?.status === 404) return 'githubUserNotFound'
  if (error?.status === 403 || error?.status === 429) return 'githubRateLimit'
  return 'githubLoadError'
}

export default function GitHubIntegrationPage() {
  const { t } = useTranslation(['user', 'errors'])
  const { showToast } = useToast()
  const [username, setUsername] = useState('')
  const [queryEnabled, setQueryEnabled] = useState(false)
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('')
  const [page, setPage] = useState(1)
  const [selectedProject, setSelectedProject] = useState('')
  const projects = usePortfolioItems('projects', { page: 1, pageSize: 100 })
  const profile = useGitHubProfile(username, queryEnabled)
  const reposQuery = useGitHubRepositories(username, queryEnabled)
  const sync = useSyncGitHub()
  const attach = useAttachRepository()
  const form = useForm({ resolver: zodResolver(accountSchema), defaultValues: { account: '' } })
  const watchedAccount = form.watch('account')
  const invalidAccount = watchedAccount && !parseUsername(watchedAccount)
  const repositories = useMemo(() => reposQuery.data?.items || [], [reposQuery.data?.items])
  const languages = useMemo(
    () => [...new Set(repositories.map((repo) => repo.language).filter(Boolean))].sort(),
    [repositories],
  )
  const filtered = repositories.filter((repo) => {
    const haystack =
      `${repo.name || ''} ${repo.description || ''} ${repo.full_name || ''}`.toLowerCase()
    return haystack.includes(search.toLowerCase()) && (!language || repo.language === language)
  })
  const pageSize = 8
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visibleRepos = filtered.slice((page - 1) * pageSize, page * pageSize)
  const profileData = profile.data?.profile || profile.data?.user || profile.data
  const authorized = profileData?.authorized === true || profileData?.isAuthorized === true

  const submit = ({ account }) => {
    const normalized = parseUsername(account)
    if (!normalized) return
    setUsername(normalized)
    setPage(1)
    setQueryEnabled(true)
  }

  const attachRepository = async (repository) => {
    const url = repositoryUrl(repository)
    if (!url || !selectedProject) return
    try {
      await attach.mutateAsync({
        projectId: selectedProject,
        repository: {
          id: repository.id,
          name: repository.name,
          fullName: repository.full_name || `${username}/${repository.name}`,
          description: repository.description || '',
          language: repository.language || '',
          stars: repository.stargazers_count ?? repository.stars ?? 0,
          url,
        },
      })
      showToast({ title: t('repositoryAttached'), tone: 'success' })
    } catch {
      showToast({ title: t('repositoryAttachError'), tone: 'error' })
    }
  }

  const refresh = async () => {
    if (authorized) {
      try {
        await sync.mutateAsync({ username })
        showToast({ title: t('githubSynced'), tone: 'success' })
      } catch (error) {
        showToast({ title: t(friendlyErrorKey(error)), tone: 'error' })
      }
    } else {
      await Promise.all([profile.refetch(), reposQuery.refetch()])
    }
  }

  const apiError = profile.error || reposQuery.error

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('integrationsEyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t('githubTitle')}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('githubDescription')}</p>
      </header>
      <Card>
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-canvas">
            <Github aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">{t('githubConnectTitle')}</h2>
            <p className="mt-1 text-sm leading-6 text-muted">{t('githubManualFallback')}</p>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]"
              onSubmit={form.handleSubmit(submit)}
              noValidate
            >
              <Input
                label={t('githubUsernameOrUrl')}
                placeholder={t('githubInputPlaceholder')}
                error={
                  form.formState.errors.account?.message ||
                  (invalidAccount ? t('githubInvalidAccount') : undefined)
                }
                {...form.register('account')}
              />
              <div className="self-end">
                <Button type="submit" disabled={!watchedAccount || Boolean(invalidAccount)}>
                  {t('loadGitHub')}
                </Button>
              </div>
            </form>
            {queryEnabled && username && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  <Badge tone={authorized ? 'success' : 'neutral'}>
                    {authorized ? t('githubAuthorized') : t('githubPublicOnly')}
                  </Badge>
                  {profileData && (
                    <a
                      className="break-all text-sm font-semibold text-leaf-700 underline"
                      href={
                        isSafeHttpUrl(profileData.html_url) ||
                        `https://github.com/${encodeURIComponent(username)}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {profileData.name || profileData.login || username} · {t('githubProfileLink')}
                    </a>
                  )}
                </div>
                <Button
                  variant="secondary"
                  onClick={refresh}
                  disabled={sync.isPending || reposQuery.isFetching}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  {sync.isPending || reposQuery.isFetching
                    ? t('refreshing')
                    : t('refreshRepositories')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {queryEnabled && (
        <Card title={t('githubReposTitle')} description={t('githubReposDescription')}>
          {profile.isLoading || reposQuery.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
            </div>
          ) : apiError ? (
            <EmptyState
              title={t(friendlyErrorKey(apiError))}
              description={t('githubRetryGuidance', { seconds: apiError.retryAfterSeconds || 0 })}
              action={
                <Button variant="secondary" onClick={refresh}>
                  {t('retry')}
                </Button>
              }
            />
          ) : (
            <>
              <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
                <Input
                  label={t('searchRepositories')}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setPage(1)
                  }}
                  leadingIcon={<Search size={16} />}
                />
                <Select
                  label={t('filterLanguage')}
                  value={language}
                  onChange={(event) => {
                    setLanguage(event.target.value)
                    setPage(1)
                  }}
                >
                  <option value="">{t('allLanguages')}</option>
                  {languages.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
                {projects.isLoading ? (
                  <div aria-busy="true" aria-label={t('loadingProjects')}>
                    <span className="text-sm font-medium">{t('attachToProject')}</span>
                    <Skeleton className="mt-2 h-11" />
                  </div>
                ) : projects.isError ? (
                  <div className="self-end rounded-xl border border-line p-3 text-sm">
                    <p role="alert">{t('projectsLoadError')}</p>
                    <Button
                      className="mt-2"
                      variant="secondary"
                      onClick={() => void projects.refetch()}
                    >
                      {t('retry')}
                    </Button>
                  </div>
                ) : projects.data?.items?.length ? (
                  <Select
                    label={t('attachToProject')}
                    value={selectedProject}
                    onChange={(event) => setSelectedProject(event.target.value)}
                  >
                    <option value="">{t('chooseProject')}</option>
                    {projects.data.items.map((project) => (
                      <option key={project.id || project._id} value={project.id || project._id}>
                        {project.title}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <p className="self-end rounded-xl bg-canvas p-3 text-sm text-muted">
                    {t('noProjectsToAttach')}
                  </p>
                )}
              </div>
              {reposQuery.data?.cachedAt && (
                <p className="mb-3 text-xs text-muted">
                  {t('githubCachedAt', {
                    date: formatDate(reposQuery.data.cachedAt, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }),
                  })}
                </p>
              )}
              {reposQuery.data?.total > 0 && (
                <p className="mb-3 text-xs text-muted">
                  {t('repositoryCount', { count: formatNumber(reposQuery.data.total) })}
                </p>
              )}
              {filtered.length === 0 ? (
                <EmptyState
                  title={
                    repositories.length ? t('noMatchingRepositories') : t('githubNoRepositories')
                  }
                  description={
                    repositories.length
                      ? t('tryDifferentFilters')
                      : t('githubNoRepositoriesDescription')
                  }
                />
              ) : (
                <>
                  <ul className="grid gap-3 md:grid-cols-2">
                    {visibleRepos.map((repo) => (
                      <li
                        key={repo.id || repo.full_name}
                        className="rounded-2xl border border-line p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="break-words font-semibold">{repo.name}</h3>
                            <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted">
                              {repo.description || t('noRepositoryDescription')}
                            </p>
                          </div>
                          <Badge>{repo.language || t('languageUnknown')}</Badge>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                          <span>
                            {t('repositoryStars', {
                              count: formatNumber(repo.stargazers_count ?? repo.stars ?? 0),
                            })}
                          </span>
                          <span>
                            {t('repositoryUpdated', {
                              date: repo.updated_at
                                ? formatDate(repo.updated_at, { dateStyle: 'medium' })
                                : t('dateUnknown'),
                            })}
                          </span>
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-3">
                          {repositoryUrl(repo) ? (
                            <a
                              className="text-sm font-medium text-leaf-700 underline"
                              href={repositoryUrl(repo)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {t('openRepository')}
                            </a>
                          ) : (
                            <span className="text-sm text-muted">{t('invalidRepositoryUrl')}</span>
                          )}
                          <Button
                            size="sm"
                            disabled={!selectedProject || !repositoryUrl(repo) || attach.isPending}
                            onClick={() => void attachRepository(repo)}
                          >
                            {t('attachRepository')}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <nav
                    className="mt-5 flex items-center justify-between gap-4"
                    aria-label={t('repositoryPagination')}
                  >
                    <Button
                      variant="secondary"
                      disabled={page <= 1}
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                    >
                      {t('previous')}
                    </Button>
                    <span className="text-sm text-muted">
                      {t('pageLabel', { page, pages: pageCount })}
                    </span>
                    <Button
                      variant="secondary"
                      disabled={page >= pageCount}
                      onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                    >
                      {t('next')}
                    </Button>
                  </nav>
                </>
              )}
            </>
          )}
        </Card>
      )}
    </div>
  )
}
