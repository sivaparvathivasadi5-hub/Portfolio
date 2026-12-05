import { describe, expect, it } from 'vitest'
import i18n from '@/i18n/index.js'
import {
  isSafeHttpUrl,
  normalizeTechnologies,
  normalizeVisibility,
  profileSchema,
  sanitizeDescription,
  socialLinkSchema,
  timelineSchema,
  toSafeMailto,
} from './portfolio.js'

describe('portfolio validation and safety', () => {
  it('only returns validated HTTP and HTTPS links for external anchors', () => {
    expect(isSafeHttpUrl('https://github.com/octocat')).toBe('https://github.com/octocat')
    expect(isSafeHttpUrl('  https://github.com/octocat  ')).toBe('https://github.com/octocat')
    expect(isSafeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(isSafeHttpUrl('data:text/html,test')).toBeNull()
    expect(isSafeHttpUrl('//example.com/path')).toBeNull()
    expect(isSafeHttpUrl('https://user:password@example.com')).toBeNull()
  })

  it('only creates mail links for valid email addresses', () => {
    expect(toSafeMailto('person@example.com')).toBe('mailto:person@example.com')
    expect(toSafeMailto('person@example.com?subject=javascript:alert(1)')).toBeNull()
    expect(toSafeMailto('person@example.com\r\nBcc:attacker@example.com')).toBeNull()
  })

  it('enforces lowercase slug rules and explicit public visibility', () => {
    const base = {
      headline: 'Designer',
      bio: 'About me',
      location: '',
      slug: 'asha-rao',
      isPublic: false,
    }
    expect(profileSchema.safeParse(base).success).toBe(true)
    expect(profileSchema.safeParse({ ...base, slug: 'Asha Rao' }).success).toBe(false)
    expect(normalizeVisibility({ visibility: 'private' })).toBe(false)
    expect(normalizeVisibility({ isPublic: true })).toBe(true)
  })

  it('accepts only HTTP and HTTPS social links', () => {
    expect(
      socialLinkSchema.safeParse({
        platform: 'linkedin',
        url: 'https://linkedin.com/in/asha',
        isPublic: true,
      }).success,
    ).toBe(true)
    const ftp = socialLinkSchema.safeParse({
      platform: 'linkedin',
      url: 'ftp://example.com/asha',
      isPublic: true,
    })
    expect(ftp.success).toBe(false)
    expect(ftp.error.issues[0].message).toBe(i18n.t('validation:invalidUrl'))
  })

  it('validates timeline ranges and the current role option', () => {
    const entry = {
      title: 'Designer',
      organization: 'Studio',
      location: '',
      startDate: '2024-01',
      endDate: '2023-12',
      present: false,
      description: '',
      isPublic: false,
    }
    const invalid = timelineSchema.safeParse(entry)
    expect(invalid.success).toBe(false)
    expect(
      invalid.error.issues.some((issue) => issue.message === i18n.t('validation:invalidDateRange')),
    ).toBe(true)
    expect(timelineSchema.safeParse({ ...entry, endDate: '', present: true }).success).toBe(true)
  })

  it('normalizes technology tags and strips markup from descriptions', () => {
    expect(normalizeTechnologies(' React, CSS, React, ')).toEqual(['React', 'CSS'])
    const clean = sanitizeDescription('<script>alert(1)</script><b>Work</b>\nProject')
    expect(clean).not.toMatch(/<script|<b>/i)
    expect(clean).toContain('Work')
    expect(clean).toContain('Project')
  })
})
