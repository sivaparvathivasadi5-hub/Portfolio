import i18n from '../i18n.js'

export function getLocalizedError(error, fallback) {
  const code = error?.response?.data?.error?.code
  if (code && i18n.exists(`common:errors.${code}`)) return i18n.t(`common:errors.${code}`)
  return fallback || i18n.t('common:genericError')
}
