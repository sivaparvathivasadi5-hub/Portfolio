import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { z } from 'zod'

const localeFiles = import.meta.glob('./locales/*/*.json')
const supportedLanguages = ['en', 'te', 'hi']
const storedLanguage =
  typeof localStorage === 'undefined' ? null : localStorage.getItem('portfolio-language')

function pseudoLocalize(value) {
  if (Array.isArray(value)) return value.map(pseudoLocalize)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, pseudoLocalize(entry)]),
    )
  }
  if (typeof value !== 'string') return value
  const placeholders = []
  const protectedText = value.replace(/{{\s*[^}]+\s*}}/g, (match) => {
    placeholders.push(match)
    return `\uE000${placeholders.length - 1}\uE001`
  })
  const expanded = protectedText.replace(/([aeiou])/gi, '$1$1') + ' ~~~'
  return `⟦ ${expanded.replace(/\uE000(\d+)\uE001/g, (_, index) => placeholders[index])} ⟧`
}

const localeBackend = {
  type: 'backend',
  init() {},
  read(language, namespace, callback) {
    const pseudo = language === 'en-XA' && import.meta.env.DEV
    const resourceLanguage = pseudo ? 'en' : language
    const load = localeFiles[`./locales/${resourceLanguage}/${namespace}.json`]
    if (!load) {
      callback(new Error(`Missing translation resource: ${resourceLanguage}/${namespace}`), false)
      return
    }
    load()
      .then((module) => callback(null, pseudo ? pseudoLocalize(module.default) : module.default))
      .catch((error) => callback(error, false))
  },
}

i18n
  .use(localeBackend)
  .use(initReactI18next)
  .init({
    lng: supportedLanguages.includes(storedLanguage) ? storedLanguage : 'en',
    fallbackLng: 'en',
    supportedLngs: [...supportedLanguages, ...(import.meta.env.DEV ? ['en-XA'] : [])],
    ns: ['common', 'validation'],
    defaultNS: 'common',
    fallbackNS: 'common',
    interpolation: { escapeValue: false },
    react: { useSuspense: true },
  })

i18n.on('languageChanged', (language) => {
  if (supportedLanguages.includes(language)) localStorage.setItem('portfolio-language', language)
  document.documentElement.lang = language
})

const validationKeys = {
  invalid_type: (issue) => (issue.input === undefined ? 'required' : 'invalidType'),
  invalid_format: () => 'invalidFormat',
  too_small: (issue) => (issue.origin === 'string' ? 'tooSmall' : 'invalid'),
  too_big: (issue) => (issue.origin === 'string' ? 'tooLarge' : 'invalid'),
}

z.config({
  customError: (issue) => {
    const key = issue.params?.translationKey || validationKeys[issue.code]?.(issue) || 'invalid'
    const interpolation =
      issue.code === 'too_small' ? { minimum: issue.minimum } : { maximum: issue.maximum }
    return i18n.t(`validation:${key}`, interpolation)
  },
})

export function isSupportedLanguage(language) {
  return supportedLanguages.includes(language)
}

export default i18n
