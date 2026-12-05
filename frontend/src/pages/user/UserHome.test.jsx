import React from 'react'
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import UserHome from './UserHome.jsx'

const mocks = vi.hoisted(() => ({ profile: vi.fn(), items: vi.fn() }))

vi.mock('@/hooks/usePortfolioData.js', () => ({
  useMyProfile: mocks.profile,
  usePortfolioItems: mocks.items,
}))

vi.mock('@/components/ui/index.js', async (importOriginal) => {
  const original = await importOriginal()
  return { ...original, useToast: () => ({ showToast: vi.fn() }) }
})

describe('portfolio dashboard', () => {
  it('shows API profile status, reviewer feedback, and readiness checklist', async () => {
    mocks.profile.mockReturnValue({
      data: {
        name: 'Asha Rao',
        headline: 'Designer',
        bio: 'About me',
        slug: 'asha-rao',
        isPublic: true,
        portfolioStatus: 'published',
        latestReviewerFeedback: 'Great project detail.',
      },
      isLoading: false,
      isError: false,
    })
    mocks.items.mockImplementation((resource) => ({
      data: {
        items: [],
        total: { skills: 2, projects: 1, socialLinks: 1, education: 0, experience: 0 }[resource],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }))
    render(
      <MemoryRouter>
        <UserHome />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Build your professional story')).toBeInTheDocument()
    expect(screen.getByText('Published')).toBeInTheDocument()
    expect(screen.getByText('Great project detail.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View public portfolio/ })).toHaveAttribute(
      'href',
      '/u/asha-rao',
    )
    expect(screen.getByRole('img', { name: 'Profile completeness: 80%' })).toBeInTheDocument()
  })
})
