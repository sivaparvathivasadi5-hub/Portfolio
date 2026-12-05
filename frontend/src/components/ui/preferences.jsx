import { Globe2, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { usePreferences } from '@/context/PreferencesContext.jsx'
import { useToast } from '@/context/ToastContext.jsx'

export function ThemeToggle() {
  const { theme, toggleTheme } = usePreferences()
  const { t } = useTranslation()
  const { showToast } = useToast()
  const handleToggle = async () => {
    try {
      await toggleTheme()
    } catch {
      showToast({ title: t('preferences.themeSaveFailed'), tone: 'error' })
    }
  }
  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={theme === 'dark' ? t('theme.light') : t('theme.dark')}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600 dark:text-[#edf2ec]"
    >
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation()
  const { setLanguage } = usePreferences()
  const { showToast } = useToast()
  const handleChange = async (event) => {
    try {
      await setLanguage(event.target.value)
    } catch {
      showToast({ title: t('preferences.languageSaveFailed'), tone: 'error' })
    }
  }
  return (
    <label className="inline-flex items-center gap-1.5 text-sm text-muted">
      <Globe2 size={16} aria-hidden="true" />
      <span className="sr-only">{t('language.label')}</span>
      <select
        aria-label={t('language.label')}
        value={i18n.resolvedLanguage?.slice(0, 2) || 'en'}
        onChange={handleChange}
        className="max-w-24 cursor-pointer bg-transparent py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600"
      >
        {[
          ['en', 'language.names.en'],
          ['te', 'language.names.te'],
          ['hi', 'language.names.hi'],
        ].map(([code, labelKey]) => (
          <option key={code} value={code}>
            {t(labelKey)}
          </option>
        ))}
      </select>
    </label>
  )
}
