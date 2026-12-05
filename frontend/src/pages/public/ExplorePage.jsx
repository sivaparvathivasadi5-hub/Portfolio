import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button, Card, Skeleton } from '@/components/ui/index.js'
import { getPublicDirectory } from '@/services/publicPortfolio.js'
import { normalizePortfolioPage } from '@/services/portfolio.js'
import { normalizePublicDirectoryProfile } from '@/utils/publicDirectory.js'

const PAGE_SIZE = 12

async function loadDirectory({ search, skill, page, signal }) {
  const result = await getPublicDirectory({ search, skill, page, pageSize: PAGE_SIZE }, signal)
  const source = Array.isArray(result) ? result : result?.items || result?.profiles || []
  const normalized = normalizePortfolioPage({ ...result, items: source }, page, PAGE_SIZE)
  return {
    ...normalized,
    items: normalized.items.map(normalizePublicDirectoryProfile).filter(Boolean),
  }
}

export default function ExplorePage() {
  const { t } = useTranslation(['public', 'errors'])
  const [search, setSearch] = useState('')
  const [skill, setSkill] = useState('')
  const [filters, setFilters] = useState({ search: '', skill: '' })
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ['public-directory', filters, page],
    queryFn: ({ signal }) => loadDirectory({ ...filters, page, signal }),
  })

  function applyFilters(event) {
    event.preventDefault()
    setPage(1)
    setFilters({ search: search.trim(), skill: skill.trim() })
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('directoryEyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold">{t('directoryTitle')}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t('directoryDescription')}</p>
      </header>

      <form
        onSubmit={applyFilters}
        className="mb-8 grid gap-4 rounded-2xl border border-line bg-white p-4 dark:bg-[#202923] sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div>
          <label htmlFor="directory-search" className="block text-sm font-medium">
            {t('directorySearch')}
          </label>
          <input
            id="directory-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={120}
            className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="directory-skill" className="block text-sm font-medium">
            {t('directorySkillFilter')}
          </label>
          <input
            id="directory-skill"
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            maxLength={80}
            className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm"
          />
        </div>
        <Button type="submit">{t('directoryApplyFilters')}</Button>
      </form>

      {query.isLoading ? (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          role="status"
          aria-busy="true"
          aria-label={t('directoryLoading')}
        >
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-52" />
          ))}
        </div>
      ) : query.isError ? (
        <Card title={t('directoryError')} description={t('directoryErrorDescription')}>
          <Button className="mt-4" onClick={() => void query.refetch()}>
            {t('retry', { ns: 'errors' })}
          </Button>
        </Card>
      ) : (
        <>
          {query.data.items.length === 0 ? (
            <Card title={t('directoryEmptyTitle')} description={t('directoryEmptyDescription')} />
          ) : (
            <>
              <p className="mb-4 text-sm text-muted" role="status">
                {t('directoryResultCount', { count: query.data.items.length })}
              </p>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {query.data.items.map((profile) => (
                  <li key={profile.slug}>
                    <Link
                      to={`/u/${encodeURIComponent(profile.slug)}`}
                      className="block h-full rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600 dark:bg-[#202923]"
                    >
                      <div className="flex items-center gap-4">
                        {profile.avatarUrl ? (
                          <img
                            className="size-14 rounded-2xl object-cover"
                            src={profile.avatarUrl}
                            alt={t('directoryAvatarAlt', { name: profile.name })}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="grid size-14 place-items-center rounded-2xl bg-leaf-100 font-display text-xl font-bold text-leaf-800"
                          >
                            {(profile.name || t('professional')).slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <h2 className="break-words font-display text-lg font-bold">
                            {profile.name || t('professional')}
                          </h2>
                          {profile.headline && (
                            <p className="mt-1 break-words text-sm text-muted">
                              {profile.headline}
                            </p>
                          )}
                        </div>
                      </div>
                      {profile.skills.length > 0 && (
                        <ul
                          className="mt-5 flex flex-wrap gap-2"
                          aria-label={t('directoryPublicSkills')}
                        >
                          {profile.skills.map((name) => (
                            <li
                              key={name}
                              className="rounded-full bg-leaf-50 px-3 py-1 text-xs font-medium text-leaf-800 dark:bg-[#2b3b2d] dark:text-[#dce9dd]"
                            >
                              {name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {query.data.pageCount > 1 && (
            <nav
              aria-label={t('directoryPagination')}
              className="mt-8 flex items-center justify-between gap-4"
            >
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                {t('directoryPrevious')}
              </Button>
              <span className="text-sm text-muted">
                {t('directoryPageLabel', {
                  page: query.data.page,
                  pages: query.data.pageCount,
                })}
              </span>
              <Button
                variant="secondary"
                disabled={page >= query.data.pageCount}
                onClick={() => setPage((current) => Math.min(query.data.pageCount, current + 1))}
              >
                {t('directoryNext')}
              </Button>
            </nav>
          )}
        </>
      )}
    </main>
  )
}
