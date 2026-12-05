import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProfilePage from './ProfilePage.jsx'

const mocks = vi.hoisted(() => ({ query: vi.fn() }))

vi.mock('@/hooks/usePublicPortfolio.js', () => ({
  usePublicPortfolio: mocks.query,
}))

vi.mock('@/hooks/useSeoMetadata.js', () => ({
  useSeoMetadata: vi.fn(),
}))

vi.mock('@/services/documents.js', () => ({
  getDocumentAccessUrl: vi.fn(),
}))

vi.mock('@/components/portfolio/PortfolioRenderer.jsx', () => ({
  default: () => null,
}))

vi.mock('@/components/ui/index.js', () => ({
  Button: ({ children }) => <button>{children}</button>,
  Card: ({ title, description, children }) => (
    <section>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </section>
  ),
  Skeleton: () => <div />,
}))

vi.mock('@/context/ToastContext.jsx', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) =>
      ({
        notFoundTitle: 'Portfolio not found',
        notFoundDescription: 'This portfolio is unavailable.',
      })[key] || key,
  }),
}))

afterEach(cleanup)

function renderPublicProfile() {
  return render(
    <MemoryRouter initialEntries={['/u/hidden-slug']}>
      <Routes>
        <Route path="/u/:slug" element={<ProfilePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('public portfolio privacy', () => {
  it.each([
    [{ data: { hidden: true }, isLoading: false, isError: false }],
    [{ error: { status: 403 }, isLoading: false, isError: true }],
    [{ error: { status: 404 }, isLoading: false, isError: true }],
  ])('shows the same not-found response for hidden or absent portfolios', (query) => {
    mocks.query.mockReturnValue(query)
    renderPublicProfile()
    expect(screen.getByRole('heading', { name: 'Portfolio not found' })).toBeInTheDocument()
    expect(screen.getByText('This portfolio is unavailable.')).toBeInTheDocument()
    expect(screen.queryByText('hidden-slug')).not.toBeInTheDocument()
  })
})
