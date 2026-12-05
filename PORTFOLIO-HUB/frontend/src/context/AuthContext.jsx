import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { setCsrfToken } from '../services/api.js'
import i18n from '../i18n.js'
import { supportedLanguages } from '../i18n.js'

const AuthContext = createContext(null)
async function ensureCsrfToken() { const { data } = await api.get('/auth/csrf'); setCsrfToken(data.csrfToken) }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    ensureCsrfToken().then(() => api.get('/auth/me')).then(async ({ data }) => { if (active) { setUser(data.user); if (supportedLanguages.includes(data.user.preferredLanguage)) await i18n.changeLanguage(data.user.preferredLanguage) } }).catch(() => { if (active) setUser(null) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const login = useCallback(async credentials => { await ensureCsrfToken(); const { data } = await api.post('/auth/login', credentials); setUser(data.user); if (supportedLanguages.includes(data.user.preferredLanguage)) await i18n.changeLanguage(data.user.preferredLanguage); return data.user }, [])
  const logout = useCallback(async () => { try { await api.post('/auth/logout') } catch { /* Clear local access even if the server is temporarily unavailable. */ } finally { setUser(null) } }, [])
  const setPreferredLanguage = useCallback(async language => {
    if (!supportedLanguages.includes(language)) throw new Error('Unsupported language.')
    await i18n.changeLanguage(language)
    if (user) {
      const { data } = await api.patch('/me/language', { preferredLanguage: language })
      setUser(current => current ? { ...current, preferredLanguage: data.data.preferredLanguage } : current)
    }
    return language
  }, [user])
  const value = useMemo(() => ({ user, loading, login, logout, setPreferredLanguage }), [user, loading, login, logout, setPreferredLanguage])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth must be used within AuthProvider'); return context }
