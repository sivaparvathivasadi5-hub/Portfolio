import { describe, expect, it } from 'vitest'
import { sanitizeSentryEvent } from './errorMonitoring.js'

describe('Sentry event privacy', () => {
  it('removes user, request, breadcrumb, and error-message data', () => {
    const event = sanitizeSentryEvent({
      message: 'Failure for person@example.com',
      transaction: '/u/person-private-slug',
      user: { email: 'person@example.com', id: 'user-123' },
      request: { url: '/reset-password?token=private' },
      breadcrumbs: [{ message: 'typed email person@example.com' }],
      contexts: { profile: { name: 'Private User' } },
      extra: { password: 'private' },
      tags: { accountId: 'user-123' },
      fingerprint: ['person@example.com'],
      logentry: { message: 'User entered person@example.com' },
      spans: [{ description: '/u/person-private-slug' }],
      debug_meta: { source: 'private' },
      exception: {
        values: [{ type: 'TypeError', value: 'Failed for person@example.com' }],
      },
    })

    expect(event.message).toBe('Frontend error')
    expect(event.transaction).toBe('frontend')
    expect(event.user).toBeUndefined()
    expect(event.request).toBeUndefined()
    expect(event.breadcrumbs).toBeUndefined()
    expect(event.contexts).toBeUndefined()
    expect(event.extra).toBeUndefined()
    expect(event.tags).toBeUndefined()
    expect(event.fingerprint).toBeUndefined()
    expect(event.logentry).toBeUndefined()
    expect(event.spans).toBeUndefined()
    expect(event.debug_meta).toBeUndefined()
    expect(event.exception.values).toEqual([{ type: 'Error', value: 'Frontend error' }])
    expect(JSON.stringify(event)).not.toContain('person@example.com')
    expect(JSON.stringify(event)).not.toContain('private')
  })
})
