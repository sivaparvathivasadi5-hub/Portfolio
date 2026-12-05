import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }))

vi.mock('./apiClient.js', () => ({ apiClient: api }))

import {
  checkProjectDeployment,
  getGitHubProfile,
  getGitHubRepositories,
  getProjectDeployments,
  normalizeDeploymentList,
  normalizeRepositoryPage,
  syncGitHubRepositories,
} from './integrations.js'

describe('integration API services', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requests profile and repository data from the API with the entered account', async () => {
    api.get.mockResolvedValue({ data: { data: { username: 'octocat' } } })
    const signal = new AbortController().signal

    await getGitHubProfile('octocat', signal)
    await getGitHubRepositories('octocat', signal)

    expect(api.get).toHaveBeenNthCalledWith(1, '/integrations/github/profile', {
      params: { username: 'octocat' },
      signal,
    })
    expect(api.get).toHaveBeenNthCalledWith(2, '/integrations/github/repos', {
      params: { username: 'octocat' },
      signal,
    })
  })

  it('syncs only through the explicit authorized-sync endpoint', async () => {
    api.post.mockResolvedValue({ data: { synced: true } })
    await syncGitHubRepositories({ username: 'octocat' })
    expect(api.post).toHaveBeenCalledWith('/integrations/github/sync', { username: 'octocat' })
  })

  it('reads deployment records and calls the project health-check endpoint', async () => {
    api.get.mockResolvedValue({ data: { deployments: [{ id: 'd1' }] } })
    api.post.mockResolvedValue({ data: { status: 'active' } })
    await getProjectDeployments('p/1')
    await checkProjectDeployment('p/1', 'd/1')
    expect(api.get).toHaveBeenCalledWith('/projects/p%2F1/deployments', { signal: undefined })
    expect(api.post).toHaveBeenCalledWith('/projects/p%2F1/deployments/d%2F1/check')
  })

  it('normalizes supported repository and deployment response shapes', () => {
    expect(
      normalizeRepositoryPage({ repositories: [{ id: 1 }], cachedAt: '2026-01-01', total: 1 }),
    ).toEqual({
      items: [{ id: 1 }],
      cachedAt: '2026-01-01',
      total: 1,
    })
    expect(normalizeDeploymentList({ items: [{ id: 'd1' }] })).toEqual([{ id: 'd1' }])
    expect(normalizeDeploymentList(null)).toEqual([])
  })
})
