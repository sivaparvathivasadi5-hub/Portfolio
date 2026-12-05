import React from 'react'
import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext.jsx'
import { PreferencesProvider } from './PreferencesContext.jsx'
import { ToastProvider } from './ToastContext.jsx'
import { getAccessToken, clearAccessToken } from '@/utils/accessToken.js'

const authMocks = vi.hoisted(() => ({
  currentUserRequest: vi.fn(),
  refreshRequest: vi.fn(),
}))

vi.mock('@/services/auth.js', () => ({
  currentUserRequest: authMocks.currentUserRequest,
  refreshRequest: authMocks.refreshRequest,
  forceChangePasswordRequest: vi.fn(),
  loginRequest: vi.fn(),
  logoutRequest: vi.fn(),
}))

function SessionStatus() {
  const { role, status, loading } = useAuth()
  return <p>{loading ? 'loading' : `${role}:${status}`}</p>
}

function wrapper({ children }) {
  return (
    <ToastProvider>
      <PreferencesProvider>
        <AuthProvider idleTimeoutMs={60000}>{children}</AuthProvider>
      </PreferencesProvider>
    </ToastProvider>
  )
}

describe('AuthProvider session restore', () => {
  afterEach(() => {
    clearAccessToken()
    authMocks.currentUserRequest.mockReset()
    authMocks.refreshRequest.mockReset()
  })

  it('silently refreshes, fetches the current user, and keeps the token in memory', async () => {
    authMocks.refreshRequest.mockResolvedValue({ accessToken: 'short-lived-access-token' })
    authMocks.currentUserRequest.mockResolvedValue({
      user: { id: 'admin-1', role: 'admin', status: 'active' },
    })
    render(<SessionStatus />, { wrapper })
    await waitFor(() => expect(screen.getByText('admin:active')).toBeInTheDocument())
    expect(authMocks.refreshRequest).toHaveBeenCalledOnce()
    expect(authMocks.currentUserRequest).toHaveBeenCalledOnce()
    expect(getAccessToken()).toBe('short-lived-access-token')
    expect(localStorage.getItem('portfolio-language')).toBeTruthy()
  })
})
