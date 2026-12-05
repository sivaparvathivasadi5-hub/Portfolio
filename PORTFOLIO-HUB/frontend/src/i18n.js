import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import te from './locales/te.json'
import hi from './locales/hi.json'

export const LANGUAGE_KEY = 'portfolio-hub-language'
export const supportedLanguages = ['en', 'te', 'hi']
export const localeByLanguage = { en: 'en-US', te: 'te-IN', hi: 'hi-IN' }

function initialLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY)
    if (supportedLanguages.includes(saved)) return saved
  } catch { /* Storage may be disabled; use the browser preference. */ }
  const browser = (navigator.language || 'en').toLowerCase().split('-')[0]
  return supportedLanguages.includes(browser) ? browser : 'en'
}

i18n.use(initReactI18next).init({
  resources: { en, te, hi },
  lng: initialLanguage(),
  fallbackLng: 'en',
  supportedLngs: supportedLanguages,
  ns: ['common', 'auth', 'marketing', 'admin', 'user', 'portfolio', 'validation', 'notifications'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
  returnNull: false,
  debug: import.meta.env.DEV,
})

i18n.on('languageChanged', language => {
  const normalized = supportedLanguages.includes(language) ? language : 'en'
  document.documentElement.lang = normalized
  document.documentElement.dataset.locale = localeByLanguage[normalized]
  try { localStorage.setItem(LANGUAGE_KEY, normalized) } catch { /* Language still changes for this session. */ }
})
document.documentElement.lang = i18n.language
document.documentElement.dataset.locale = localeByLanguage[i18n.language] || localeByLanguage.en

export default i18n
