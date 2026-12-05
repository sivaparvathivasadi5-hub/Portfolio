/* eslint-disable react-refresh/only-export-components */
import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/AuthContext.jsx'
import { Skeleton } from '@/components/ui/index.js'

function LoadingRoute() {
  const { t } = useTranslation('common')
  return (
    <main
      id="main"
      className="mx-auto grid min-h-[45vh] max-w-3xl content-center gap-4 px-5"
      aria-label={t('system.loading')}
    >
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-24" />
    </main>
  )
}

export function postLoginPath(user) {
  if (!user) return '/login'
  if (user.status !== 'active') return '/account-status'
  if (user.mustChangePassword) return '/force-change-password'
  if (user.role === 'admin') return '/admin'
  if (user.role === 'user') return '/app'
  return '/403'
}

export function RequireAuth({ children, allowForcedPasswordChange = false }) {
  const auth = useAuth()
  const location = useLocation()
  if (auth.loading) return <LoadingRoute />
  if (!auth.user) return <Navigate to="/login" replace state={{ from: location }} />
  if (auth.status !== 'active') return <Navigate to="/account-status" replace />
  if (auth.user.mustChangePassword && !allowForcedPasswordChange) {
    return <Navigate to="/force-change-password" replace />
  }
  return children || <Outlet />
}

export function RequireSession({ children }) {
  const auth = useAuth()
  if (auth.loading) return <LoadingRoute />
  if (!auth.user) return <Navigate to="/login" replace />
  return children || <Outlet />
}

export function RequireRole({ role, children }) {
  const auth = useAuth()
  if (auth.loading) return <LoadingRoute />
  if (!auth.user) return <Navigate to="/login" replace />
  if (auth.status !== 'active') return <Navigate to="/account-status" replace />
  if (auth.user.mustChangePassword) return <Navigate to="/force-change-password" replace />
  if (auth.role !== role) return <Navigate to="/403" replace />
  return children || <Outlet />
}

export function RedirectIfAuthed({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingRoute />
  if (user) return <Navigate to={postLoginPath(user)} replace />
  return children || <Outlet />
}
