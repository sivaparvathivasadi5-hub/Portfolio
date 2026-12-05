import React from 'react'
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '@/context/AuthContext.jsx'
import { postLoginPath, RequireAuth, RequireRole, RedirectIfAuthed } from './guards.jsx'

function renderGuard(path, auth, element) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/private" element={element} />
          <Route path="/login" element={<p>login route</p>} />
          <Route path="/admin" element={<p>admin route</p>} />
          <Route path="/app" element={<p>user route</p>} />
          <Route path="/403" element={<p>forbidden route</p>} />
          <Route path="/account-status" element={<p>account status route</p>} />
          <Route path="/force-change-password" element={<p>password change route</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const activeAuth = (role = 'user') => ({
  user: { id: 'user-1', role, status: 'active', mustChangePassword: false },
  role,
  status: 'active',
  loading: false,
})

describe('protected route guards', () => {
  it('redirects unauthenticated visitors to sign in', () => {
    renderGuard(
      '/private',
      { user: null, role: null, status: 'anonymous', loading: false },
      <RequireAuth>
        <p>private content</p>
      </RequireAuth>,
    )
    expect(screen.getByText('login route')).toBeInTheDocument()
  })

  it('redirects users who have the wrong role', () => {
    renderGuard(
      '/private',
      activeAuth('user'),
      <RequireRole role="admin">
        <p>admin content</p>
      </RequireRole>,
    )
    expect(screen.getByText('forbidden route')).toBeInTheDocument()
  })

  it('routes suspended accounts and forced password changes to their dedicated screens', () => {
    const suspended = {
      ...activeAuth(),
      status: 'suspended',
      user: { ...activeAuth().user, status: 'suspended' },
    }
    const { unmount } = renderGuard(
      '/private',
      suspended,
      <RequireAuth>
        <p>private</p>
      </RequireAuth>,
    )
    expect(screen.getByText('account status route')).toBeInTheDocument()
    unmount()
    const invited = { ...activeAuth(), user: { ...activeAuth().user, mustChangePassword: true } }
    renderGuard(
      '/private',
      invited,
      <RequireAuth>
        <p>private</p>
      </RequireAuth>,
    )
    expect(screen.getByText('password change route')).toBeInTheDocument()
  })

  it('redirects signed-in roles to their own landing route', () => {
    expect(postLoginPath(activeAuth('admin').user)).toBe('/admin')
    expect(postLoginPath(activeAuth('user').user)).toBe('/app')
    renderGuard(
      '/private',
      activeAuth('admin'),
      <RedirectIfAuthed>
        <p>login form</p>
      </RedirectIfAuthed>,
    )
    expect(screen.getByText('admin route')).toBeInTheDocument()
  })
})
