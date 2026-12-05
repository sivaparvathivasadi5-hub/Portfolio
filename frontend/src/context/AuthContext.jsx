/* eslint-disable react-refresh/only-export-components */
import React from 'react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clearAccessToken, getAccessToken, setAccessToken } from '@/utils/accessToken.js'
import {
  currentUserRequest,
  forceChangePasswordRequest,
  loginRequest,
  logoutRequest,
  refreshRequest,
} from '@/services/auth.js'
import { setSessionExpiredHandler } from '@/services/apiClient.js'
import { createSessionBroadcast } from '@/services/sessionBroadcast.js'
import { usePreferences } from './PreferencesContext.jsx'
import { useToast } from './ToastContext.jsx'

export const AuthContext = createContext(null)

function normalizeUser(payload = {}) {
  const source = payload.user || payload.account || payload
  const rawRole = String(source.role || '').toLowerCase()
  const role = ['portfolio_user', 'portfolio-user'].includes(rawRole) ? 'user' : rawRole
  const rawStatus = String(source.status || source.accountStatus || 'active').toLowerCase()
  const status =
    rawStatus === 'active' || rawStatus === 'enabled'
      ? 'active'
      : rawStatus === 'suspended'
        ? 'suspended'
        : 'inactive'
  return {
    ...source,
    role,
    status,
    mustChangePassword: Boolean(source.mustChangePassword || source.forcePasswordChange),
  }
}

export function AuthProvider({ children, idleTimeoutMs = 15 * 60 * 1000 }) {
  const { t } = useTranslation('common')
  const { applyProfilePreferences, clearAuthenticatedUser } = usePreferences()
  const { showToast } = useToast()
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('anonymous')
  const [loading, setLoading] = useState(true)
  const userRef = useRef(null)
  const channelRef = useRef(null)

  const acceptUser = useCallback(
    async (payload) => {
      const nextUser = normalizeUser(payload)
      userRef.current = nextUser
      setUser(nextUser)
      setStatus(nextUser.status)
      await applyProfilePreferences(nextUser)
      return nextUser
    },
    [applyProfilePreferences],
  )

  const endLocalSession = useCallback(
    ({ broadcast = false, notify = false } = {}) => {
      clearAccessToken()
      userRef.current = null
      setUser(null)
      setStatus('anonymous')
      clearAuthenticatedUser()
      if (broadcast) channelRef.current?.broadcastLogout()
      if (notify) showToast({ title: t('session.endedElsewhere'), tone: 'info' })
    },
    [clearAuthenticatedUser, showToast, t],
  )

  useEffect(() => {
    const channel = createSessionBroadcast(() => endLocalSession({ notify: true }))
    channelRef.current = channel
    setSessionExpiredHandler(() =>
      endLocalSession({ broadcast: true, notify: Boolean(userRef.current) }),
    )
    return () => {
      setSessionExpiredHandler(null)
      channel.close()
      channelRef.current = null
    }
  }, [endLocalSession])

  useEffect(() => {
    let active = true
    const restoreSession = async () => {
      try {
        const refresh = await refreshRequest()
        if (!refresh?.accessToken)
          throw new Error('Refresh response did not include an access token')
        setAccessToken(refresh.accessToken)
        const profile = await currentUserRequest()
        if (active) await acceptUser(profile)
      } catch {
        clearAccessToken()
        if (active) {
          userRef.current = null
          setUser(null)
          setStatus('anonymous')
          clearAuthenticatedUser()
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void restoreSession()
    return () => {
      active = false
    }
  }, [acceptUser, clearAuthenticatedUser])

  const login = useCallback(
    async (credentials) => {
      const result = await loginRequest(credentials)
      if (result?.accessToken) setAccessToken(result.accessToken)
      const profile = result?.user
        ? {
            ...result.user,
            mustChangePassword: result.mustChangePassword ?? result.user.mustChangePassword,
            forcePasswordChange: result.forcePasswordChange ?? result.user.forcePasswordChange,
          }
        : await currentUserRequest()
      const nextUser = await acceptUser(profile)
      return nextUser
    },
    [acceptUser],
  )

  const logout = useCallback(async () => {
    const hadSession = Boolean(userRef.current || getAccessToken())
    const request = hadSession ? logoutRequest().catch(() => undefined) : Promise.resolve()
    endLocalSession({ broadcast: true })
    await request
  }, [endLocalSession])

  const forceChangePassword = useCallback(
    async (newPassword) => {
      const result = await forceChangePasswordRequest({ newPassword })
      if (result?.accessToken) setAccessToken(result.accessToken)
      const profile = result?.user || (await currentUserRequest())
      return acceptUser({ ...profile, mustChangePassword: false, forcePasswordChange: false })
    },
    [acceptUser],
  )

  useEffect(() => {
    if (!user || status !== 'active') return undefined
    let timer
    const resetIdleTimer = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        showToast({ title: t('session.idleExpired'), tone: 'info' })
        void logout()
      }, idleTimeoutMs)
    }
    const activityEvents = ['pointerdown', 'keydown', 'touchstart']
    activityEvents.forEach((eventName) =>
      window.addEventListener(eventName, resetIdleTimer, { passive: true }),
    )
    resetIdleTimer()
    return () => {
      window.clearTimeout(timer)
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, resetIdleTimer))
    }
  }, [idleTimeoutMs, logout, showToast, status, t, user])

  const value = useMemo(
    () => ({
      user,
      role: user?.role || null,
      status,
      loading,
      login,
      logout,
      forceChangePassword,
    }),
    [user, status, loading, login, logout, forceChangePassword],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
