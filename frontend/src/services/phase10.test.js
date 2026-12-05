import { beforeEach, describe, expect, it, vi } from 'vitest'

const { apiClient } = vi.hoisted(() => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}))

vi.mock('./apiClient.js', () => ({ apiClient }))

import {
  getAdminAnalytics,
  getAdminAuditLogs,
  getMyAnalytics,
  markNotificationRead,
  requestMyAccountDeletion,
  requestMyDataExport,
} from './phase10.js'

describe('Phase 10 API services', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiClient.get.mockResolvedValue({ data: { data: { items: [] } } })
    apiClient.patch.mockResolvedValue({ data: { data: { ok: true } } })
    apiClient.post.mockResolvedValue({ data: { data: { accepted: true } } })
  })

  it('requests analytics from the authenticated user scope and returns API data', async () => {
    const signal = new AbortController().signal
    const result = await getMyAnalytics('30d', signal)

    expect(apiClient.get).toHaveBeenCalledWith('/users/me/analytics', {
      params: { range: '30d' },
      signal,
    })
    expect(result).toEqual({ items: [] })
  })

  it('uses the admin-only aggregate and audit endpoints with server filters', async () => {
    const params = { actor: 'admin', page: 2, pageSize: 20 }
    await getAdminAnalytics('90d')
    await getAdminAuditLogs(params)

    expect(apiClient.get).toHaveBeenNthCalledWith(1, '/admin/analytics', {
      params: { range: '90d' },
      signal: undefined,
    })
    expect(apiClient.get).toHaveBeenNthCalledWith(2, '/admin/audit-logs', {
      params,
      signal: undefined,
    })
  })

  it('encodes notification identifiers before sending mark-read requests', async () => {
    await markNotificationRead('message/with-space')

    expect(apiClient.patch).toHaveBeenCalledWith('/notifications/message%2Fwith-space', {
      read: true,
    })
  })

  it('submits only explicit data export and deletion requests', async () => {
    await requestMyDataExport()
    await requestMyAccountDeletion()

    expect(apiClient.post).toHaveBeenNthCalledWith(1, '/users/me/data-export-request', {
      format: 'json',
    })
    expect(apiClient.post).toHaveBeenNthCalledWith(2, '/users/me/account-deletion-request', {
      confirmation: 'DELETE',
    })
  })
})
