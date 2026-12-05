import React from 'react'
import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import UsersPage from './UsersPage.jsx'
import ReviewDetailPage from './ReviewDetailPage.jsx'

const mocks = vi.hoisted(() => ({
  users: vi.fn(),
  create: vi.fn(),
  edit: vi.fn(),
  status: vi.fn(),
  review: vi.fn(),
  updateReview: vi.fn(),
  toast: vi.fn(),
}))

vi.mock('@/hooks/useAdminData.js', () => ({
  useAdminUsers: mocks.users,
  useCreateAdminUser: () => ({ mutateAsync: mocks.create, isPending: false }),
  useUpdateAdminUser: () => ({ mutateAsync: mocks.edit, isPending: false }),
  useUpdateAdminUserStatus: () => ({ mutateAsync: mocks.status, isPending: false }),
  useAdminReview: mocks.review,
  useUpdateAdminReview: () => ({ mutateAsync: mocks.updateReview, isPending: false }),
}))

vi.mock('@/components/ui/index.js', async (importOriginal) => {
  const original = await importOriginal()
  return { ...original, useToast: () => ({ showToast: mocks.toast }) }
})

const userRecord = {
  id: 'u-1',
  name: 'Asha Rao',
  email: 'asha@example.test',
  role: 'user',
  status: 'active',
  createdAt: '2026-01-02T00:00:00.000Z',
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.users.mockReturnValue({
    data: { items: [userRecord], total: 1, page: 1, pageSize: 8, pageCount: 1 },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  })
  mocks.create.mockResolvedValue({})
  mocks.edit.mockResolvedValue({})
  mocks.status.mockResolvedValue({})
  mocks.review.mockReturnValue({
    data: {
      id: 'r-1',
      status: 'submitted',
      title: 'Portfolio',
      profile: { name: 'Asha Rao', bio: 'Product designer' },
      projects: [],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  })
  mocks.updateReview.mockResolvedValue({})
})

describe('admin user management', () => {
  it('uses server-side search and filters and renders the returned user', async () => {
    const user = userEvent.setup()
    render(<UsersPage />)
    expect((await screen.findAllByText('Asha Rao')).length).toBeGreaterThan(0)
    await user.type(screen.getByLabelText('Search users'), 'Asha')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.selectOptions(screen.getByLabelText('Filter by status'), 'suspended')
    await waitFor(() =>
      expect(mocks.users).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Asha', status: 'suspended' }),
      ),
    )
  })

  it('requires a reason in the confirm dialog before suspending an account', async () => {
    const user = userEvent.setup()
    render(<UsersPage />)
    await user.click((await screen.findAllByRole('button', { name: 'Suspend', exact: true }))[0])
    const confirm = screen.getByRole('button', { name: 'Suspend account' })
    await user.click(confirm)
    expect(await screen.findByText('Enter a reason of at least 5 characters.')).toBeInTheDocument()
    const reasonField = screen.getByLabelText('Reason for this change')
    await user.type(reasonField, 'Policy review')
    expect(reasonField).toHaveValue('Policy review')
    await user.click(screen.getByRole('button', { name: 'Suspend account' }))
    await waitFor(() =>
      expect(mocks.status).toHaveBeenCalledWith({
        id: 'u-1',
        status: 'suspended',
        reason: 'Policy review',
      }),
    )
  })
})

describe('portfolio review decisions', () => {
  it('requires feedback before rejecting and submits the decision to the review API', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin/reviews/r-1']}>
        <Routes>
          <Route path="/admin/reviews/:id" element={<ReviewDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Product designer')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    expect(
      await screen.findByText('Add feedback before rejecting this portfolio.'),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Feedback'), 'Please add project outcomes.')
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    await waitFor(() =>
      expect(mocks.updateReview).toHaveBeenCalledWith({
        id: 'r-1',
        payload: { status: 'rejected', feedback: 'Please add project outcomes.' },
      }),
    )
  })
})
