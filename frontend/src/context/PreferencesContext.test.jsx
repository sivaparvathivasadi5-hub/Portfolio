import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n/index.js'
import { PreferencesProvider, usePreferences } from './PreferencesContext.jsx'
import { updateMyPreferences } from '@/services/preferences.js'

vi.mock('@/services/preferences.js', () => ({
  updateMyPreferences: vi.fn().mockResolvedValue({}),
}))

describe('language preference precedence', () => {
  beforeEach(async () => {
    localStorage.clear()
    updateMyPreferences.mockClear()
    await i18n.changeLanguage('en')
  })

  it('applies the profile language after login and saves later choices', async () => {
    const { result } = renderHook(() => usePreferences(), { wrapper: PreferencesProvider })
    await act(async () => {
      await result.current.applyProfilePreferences({
        id: 'user-1',
        preferences: { language: 'hi' },
      })
    })
    expect(i18n.resolvedLanguage).toBe('hi')
    expect(localStorage.getItem('portfolio-language')).toBe('hi')

    await act(async () => result.current.setLanguage('te'))
    expect(updateMyPreferences).toHaveBeenCalledWith({ language: 'te' })
    expect(localStorage.getItem('portfolio-language')).toBe('te')
  })

  it('keeps the last chosen language on logout', async () => {
    const { result } = renderHook(() => usePreferences(), { wrapper: PreferencesProvider })
    await act(async () => {
      await result.current.applyProfilePreferences({
        id: 'user-1',
        preferences: { language: 'hi' },
      })
    })
    act(() => result.current.clearAuthenticatedUser())
    expect(i18n.resolvedLanguage).toBe('hi')
    expect(localStorage.getItem('portfolio-language')).toBe('hi')
  })

  it('applies and persists authenticated theme preferences', async () => {
    const { result } = renderHook(() => usePreferences(), { wrapper: PreferencesProvider })

    await act(async () => {
      await result.current.applyProfilePreferences({
        id: 'user-1',
        preferences: { theme: 'dark' },
      })
    })
    expect(result.current.theme).toBe('dark')

    await act(async () => result.current.setTheme('light'))
    expect(updateMyPreferences).toHaveBeenCalledWith({ theme: 'light' })
    expect(result.current.theme).toBe('light')
    expect(localStorage.getItem('portfolio-theme')).toBe('light')
  })

  it('rolls back a theme change when the preferences API rejects it', async () => {
    const { result } = renderHook(() => usePreferences(), { wrapper: PreferencesProvider })
    await act(async () => {
      await result.current.applyProfilePreferences({ id: 'user-1', preferences: { theme: 'dark' } })
    })
    updateMyPreferences.mockRejectedValueOnce(new Error('offline'))

    await act(async () => {
      await expect(result.current.setTheme('light')).rejects.toThrow('offline')
    })
    expect(result.current.theme).toBe('dark')
  })
})
