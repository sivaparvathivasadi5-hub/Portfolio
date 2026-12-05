import { describe, expect, it } from 'vitest'
import {
  canSubmitPortfolio,
  filterPublicPortfolio,
  getReviewTimeline,
  isPortfolioNotFoundError,
  isPortfolioPublished,
  isPublicResume,
} from './publicPortfolio.js'

describe('public portfolio privacy and review states', () => {
  it('only exposes content explicitly marked public', () => {
    const visible = filterPublicPortfolio({
      profile: {
        isPublic: true,
        name: 'Ada',
        email: 'private@example.com',
        bio: 'Builder',
        contactFormPublic: true,
      },
      skills: [
        { name: 'React', isPublic: true },
        { name: 'Private skill', isPublic: false },
      ],
    })
    expect(visible.profile).toMatchObject({
      name: 'Ada',
      bio: 'Builder',
      contactFormPublic: true,
    })
    expect(visible.profile).not.toHaveProperty('email')
    expect(visible.skills).toEqual([{ name: 'React', isPublic: true }])
  })
  it.each([
    [{ status: 'draft', isPublic: true }, false],
    [{ status: 'published', isPublic: true, reviewStatus: 'rejected' }, false],
    [{ status: 'published', isPublic: false, reviewStatus: 'approved' }, false],
    [{ status: 'published', isPublic: true, reviewStatus: 'approved' }, true],
    [{ status: 'published', isPublic: true }, false],
    [{ status: 'published', isPublic: true, reviewStatus: 'rejected', approved: true }, false],
    [
      {
        status: 'published',
        isPublic: true,
        reviewStatus: 'approved',
        profile: { isPublic: false },
      },
      false,
    ],
    [
      {
        profile: { status: 'published', isPublic: true },
        review: { status: 'approved' },
      },
      true,
    ],
  ])('published gate %#', (record, expected) => expect(isPortfolioPublished(record)).toBe(expected))
  it.each([
    ['draft', ['current', 'upcoming', 'upcoming', 'upcoming']],
    ['submitted', ['complete', 'current', 'upcoming', 'upcoming']],
    ['approved', ['complete', 'complete', 'current', 'upcoming']],
    ['rejected', ['complete', 'complete', 'current', 'upcoming']],
    ['published', ['complete', 'complete', 'complete', 'current']],
  ])('tracks %s in the review timeline', (status, expectedStates) => {
    const timeline = getReviewTimeline({ portfolioStatus: status })
    expect(timeline.map(({ status: step }) => step)).toEqual([
      'draft',
      'submitted',
      status === 'rejected' ? 'rejected' : 'approved',
      'published',
    ])
    expect(timeline.map(({ state }) => state)).toEqual(expectedStates)
  })
  it('uses rejection feedback status even when portfolio status has not synchronized', () => {
    expect(getReviewTimeline({ portfolioStatus: 'draft', reviewStatus: 'rejected' })[2]).toEqual({
      status: 'rejected',
      state: 'current',
    })
  })
  it('uses generic not-found treatment for private and absent records', () => {
    expect(isPortfolioNotFoundError({ status: 404 })).toBe(true)
    expect(isPortfolioNotFoundError({ status: 403 })).toBe(true)
    expect(isPortfolioNotFoundError({ status: 503 })).toBe(false)
  })
  it('requires four checklist items before submit', () => {
    const profile = { headline: 'Engineer', bio: 'Builder', slug: 'ada' }
    expect(canSubmitPortfolio(profile, { skills: [{}], projects: [{}], socialLinks: [{}] })).toBe(
      true,
    )
    expect(canSubmitPortfolio(profile, { skills: [{}], projects: [], socialLinks: [] })).toBe(false)
  })
  it('only carries clean, explicitly public resumes into public data', () => {
    expect(
      isPublicResume({
        id: 'resume-1',
        isPublic: true,
        scanStatus: 'clean',
      }),
    ).toBe(true)
    expect(isPublicResume({ id: 'resume-2', isPublic: true, scanStatus: 'pending' })).toBe(false)
    const visible = filterPublicPortfolio({
      profile: {
        isPublic: true,
        name: 'Ada',
        resume: {
          id: 'resume-3',
          isPublic: true,
          scanStatus: 'clean',
          storageKey: 'private-storage-location',
        },
      },
    })
    expect(visible.profile.resume).toEqual({
      id: 'resume-3',
      isPublic: true,
      visibility: 'public',
      scanStatus: 'clean',
    })
  })
})
