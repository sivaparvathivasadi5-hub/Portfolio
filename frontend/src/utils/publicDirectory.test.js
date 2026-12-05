import { describe, expect, it } from 'vitest'
import { normalizePublicDirectoryProfile } from './publicDirectory.js'

describe('public directory filtering', () => {
  it('only returns published public profile fields and explicitly public skills', () => {
    const profile = normalizePublicDirectoryProfile({
      status: 'published',
      reviewStatus: 'approved',
      isPublic: true,
      profile: {
        slug: 'ada-lovelace',
        name: 'Ada Lovelace',
        headline: 'Engineer',
        bio: 'Private bio',
        contactEmail: 'private@example.com',
        avatarUrl: 'javascript:alert(1)',
        isPublic: true,
      },
      skills: [
        { name: 'React', isPublic: true },
        { name: 'Private skill', isPublic: false },
      ],
    })
    expect(profile).toEqual({
      slug: 'ada-lovelace',
      name: 'Ada Lovelace',
      headline: 'Engineer',
      avatarUrl: null,
      skills: ['React'],
    })
  })

  it.each([
    [{ status: 'draft', reviewStatus: 'approved', isPublic: true }, null],
    [{ status: 'published', reviewStatus: 'rejected', isPublic: true }, null],
    [{ status: 'published', reviewStatus: 'approved', isPublic: false }, null],
    [{ status: 'published', isPublic: true }, null],
  ])('does not expose ineligible entries %#', (entry, expected) => {
    expect(normalizePublicDirectoryProfile(entry)).toBe(expected)
  })
})
