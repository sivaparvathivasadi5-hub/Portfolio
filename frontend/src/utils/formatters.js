import i18n from '@/i18n/index.js'

const localeByLanguage = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' }

function currentLocale() {
  const language = i18n.resolvedLanguage?.split('-')[0] || 'en'
  return localeByLanguage[language] || localeByLanguage.en
}

export function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat(currentLocale(), options).format(
    value instanceof Date ? value : new Date(value),
  )
}

export function formatNumber(value, options = {}) {
  return new Intl.NumberFormat(currentLocale(), options).format(value)
}

export function formatCurrency(value, currency = 'INR', options = {}) {
  return new Intl.NumberFormat(currentLocale(), {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
    ...options,
  }).format(value)
}
