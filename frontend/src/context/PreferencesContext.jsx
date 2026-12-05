/* eslint-disable react-refresh/only-export-components */
import React from 'react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import i18n, { isSupportedLanguage } from '@/i18n/index.js'
import { updateMyPreferences } from '@/services/preferences.js'

const PreferencesContext = createContext(null)

function getInitialTheme() {
  const savedTheme = localStorage.getItem('portfolio-theme')
  return savedTheme === 'dark' ? 'dark' : 'light'
}

export function PreferencesProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme)
  const [authenticatedUser, setAuthenticatedUser] = useState(null)
  const [currentLanguage, setCurrentLanguage] = useState(i18n.resolvedLanguage || 'en')
  const lastRealLanguage = useRef('en')
  useEffect(() => {
    const syncLanguage = (language) => setCurrentLanguage(language)
    i18n.on('languageChanged', syncLanguage)
    return () => i18n.off('languageChanged', syncLanguage)
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('portfolio-theme', theme)
  }, [theme])
  const setTheme = useCallback(
    async (nextTheme) => {
      if (!['light', 'dark'].includes(nextTheme) || nextTheme === theme) return
      const previousTheme = theme
      setThemeState(nextTheme)
      if (authenticatedUser?.id || authenticatedUser?._id) {
        try {
          await updateMyPreferences({ theme: nextTheme })
        } catch (error) {
          setThemeState(previousTheme)
          throw error
        }
      }
    },
    [authenticatedUser, theme],
  )
  const toggleTheme = useCallback(
    () => setTheme(theme === 'dark' ? 'light' : 'dark'),
    [setTheme, theme],
  )
  const setLanguage = useCallback(
    async (language) => {
      if (!isSupportedLanguage(language) && language !== 'en-XA') return
      await i18n.changeLanguage(language)
      if (isSupportedLanguage(language) && (authenticatedUser?.id || authenticatedUser?._id)) {
        await updateMyPreferences({ language })
      }
    },
    [authenticatedUser],
  )
  const applyProfilePreferences = useCallback(async (profile) => {
    setAuthenticatedUser(profile || null)
    const themePreference = profile?.preferences?.theme || profile?.theme
    if (themePreference === 'light' || themePreference === 'dark') setThemeState(themePreference)
    const language = profile?.preferences?.language || profile?.language
    if (isSupportedLanguage(language)) await i18n.changeLanguage(language)
  }, [])
  const clearAuthenticatedUser = useCallback(() => setAuthenticatedUser(null), [])
  const togglePseudoLanguage = useCallback(async () => {
    if (!import.meta.env.DEV) return
    if (i18n.resolvedLanguage === 'en-XA') {
      await i18n.changeLanguage(lastRealLanguage.current)
      return
    }
    lastRealLanguage.current = isSupportedLanguage(i18n.resolvedLanguage)
      ? i18n.resolvedLanguage
      : 'en'
    await i18n.changeLanguage('en-XA')
  }, [])
  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      setLanguage,
      applyProfilePreferences,
      clearAuthenticatedUser,
      togglePseudoLanguage,
      isPseudoLocale: currentLanguage === 'en-XA',
    }),
    [
      theme,
      setTheme,
      currentLanguage,
      toggleTheme,
      setLanguage,
      applyProfilePreferences,
      clearAuthenticatedUser,
      togglePseudoLanguage,
    ],
  )
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences() {
  const value = useContext(PreferencesContext)
  if (!value) throw new Error('usePreferences must be used within PreferencesProvider')
  return value
}
