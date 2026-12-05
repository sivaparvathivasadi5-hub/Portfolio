import { describe, expect, it, vi } from 'vitest'
import { createApiClient } from './apiClient.js'

describe('API client refresh handling', () => {
  it('refreshes once for concurrent 401 responses and retries each request', async () => {
    let token = null
    let refreshCalls = 0
    const refresh = vi.fn(async () => {
      refreshCalls += 1
      await new Promise((resolve) => setTimeout(resolve, 15))
      return 'fresh-token'
    })
    const adapter = async (config) => {
      if (config.headers.Authorization === 'Bearer fresh-token') {
        return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config }
      }
      await new Promise((resolve) => setTimeout(resolve, 1))
      throw Object.assign(new Error('Unauthorized'), {
        config,
        response: { status: 401, data: { code: 'UNAUTHORIZED' }, headers: {}, config },
      })
    }
    const client = createApiClient({
      apiBaseURL: 'https://api.example.test/api/v1',
      getToken: () => token,
      setToken: (value) => {
        token = value
      },
      refresh,
      logout: vi.fn(),
      adapter,
    })

    const [first, second] = await Promise.all([client.get('/one'), client.get('/two')])

    expect(first.data.ok).toBe(true)
    expect(second.data.ok).toBe(true)
    expect(refreshCalls).toBe(1)
    expect(token).toBe('fresh-token')
  })

  it('clears the access token and invokes logout when refresh fails', async () => {
    let token = 'expired-token'
    const logout = vi.fn()
    const adapter = async (config) => {
      throw Object.assign(new Error('Unauthorized'), {
        config,
        response: { status: 401, data: { code: 'UNAUTHORIZED' }, headers: {}, config },
      })
    }
    const client = createApiClient({
      getToken: () => token,
      setToken: (value) => {
        token = value
      },
      refresh: vi.fn().mockRejectedValue(new Error('Refresh cookie expired')),
      logout,
      adapter,
    })

    await expect(client.get('/protected')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    })
    expect(token).toBeNull()
    expect(logout).toHaveBeenCalledOnce()
  })
})
