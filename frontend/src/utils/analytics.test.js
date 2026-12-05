import { describe, expect, it } from 'vitest'
import { normalizeReferrerSource } from './analytics.js'

describe('referrer privacy normalization', () => {
  it('reduces URLs to their host and rejects unstructured personal data', () => {
    expect(
      normalizeReferrerSource('https://example.com/landing?email=person@example.com', 'Other'),
    ).toBe('example.com')
    expect(normalizeReferrerSource('person@example.com', 'Other')).toBe('Other')
    expect(normalizeReferrerSource('Direct', 'Other')).toBe('Direct')
  })
})
