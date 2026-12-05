import i18n, { localeByLanguage } from '../i18n.js'

export function formatDate(value, options = {}) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const locale = localeByLanguage[i18n.resolvedLanguage] || localeByLanguage.en
  return new Intl.DateTimeFormat(locale, options).format(date)
}
