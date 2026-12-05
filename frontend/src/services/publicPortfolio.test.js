import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPublicDirectory, sendPublicContactMessage } from './publicPortfolio.js'

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

vi.mock('./apiClient.js', () => ({
  apiClient: { get: mocks.get, post: mocks.post },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('public contact and directory API calls', () => {
  it('submits contact messages without triggering session refresh', async () => {
    mocks.post.mockResolvedValue({ data: { data: { accepted: true } } })
    const payload = { name: 'Rae', email: 'rae@example.test', message: 'Hello', website: '' }

    await expect(sendPublicContactMessage('ada-roe', payload)).resolves.toEqual({ accepted: true })
    expect(mocks.post).toHaveBeenCalledWith('/public/ada-roe/contact', payload, {
      skipAuthRefresh: true,
    })
  })

  it('requests directory pages with server-side filters and pagination', async () => {
    const signal = new AbortController().signal
    mocks.get.mockResolvedValue({ data: { items: [] } })
    const params = { search: 'Ada', skill: 'Math', page: 2, pageSize: 12 }

    await getPublicDirectory(params, signal)
    expect(mocks.get).toHaveBeenCalledWith('/public/directory', {
      params,
      signal,
      skipAuthRefresh: true,
    })
  })
})
