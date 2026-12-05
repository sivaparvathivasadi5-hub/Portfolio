import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import i18n from './index.js'

const modules = import.meta.glob('./locales/*/*.json', { eager: true })
const catalogs = {}
for (const [path, module] of Object.entries(modules)) {
  const [, language, namespace] = path.match(/\.\/locales\/(\w+)\/(\w+)\.json$/)
  catalogs[language] ||= {}
  catalogs[language][namespace] = module.default
}

function flattenKeys(value, prefix = '') {
  return Object.entries(value)
    .flatMap(([key, entry]) => {
      const resourcePath = prefix ? `${prefix}.${key}` : key
      return typeof entry === 'object' && entry !== null
        ? flattenKeys(entry, resourcePath)
        : [resourcePath]
    })
    .sort()
}

describe('locale resources', () => {
  it('contains every required namespace for English, Telugu, and Hindi', () => {
    const expected = ['common', 'auth', 'admin', 'user', 'public', 'errors', 'validation'].sort()
    for (const language of ['en', 'te', 'hi']) {
      expect(Object.keys(catalogs[language]).sort()).toEqual(expected)
    }
  })

  it('provides matching translation keys in every namespace', () => {
    for (const namespace of Object.keys(catalogs.en)) {
      expect(flattenKeys(catalogs.te[namespace])).toEqual(flattenKeys(catalogs.en[namespace]))
      expect(flattenKeys(catalogs.hi[namespace])).toEqual(flattenKeys(catalogs.en[namespace]))
    }
  })

  it('loads feature namespaces on demand with English fallback configured', async () => {
    await i18n.loadNamespaces('auth')
    await i18n.changeLanguage('hi')
    expect(i18n.t('title', { ns: 'auth' })).toBe('पोर्टफोलियो हब में साइन इन करें')
    expect(i18n.options.fallbackLng).toEqual(['en'])
    await i18n.changeLanguage('en')
  })

  it('updates the document language and persists a guest language choice', async () => {
    await i18n.changeLanguage('te')
    expect(document.documentElement.lang).toBe('te')
    expect(localStorage.getItem('portfolio-language')).toBe('te')
    await i18n.changeLanguage('en')
  })

  it('uses the selected locale for Zod validation messages', async () => {
    await i18n.loadNamespaces('validation')
    await i18n.changeLanguage('te')
    const result = z.string().min(4).safeParse('a')
    expect(result.error.issues[0].message).toBe('కనీసం 4 అక్షరాలను నమోదు చేయండి.')
    await i18n.changeLanguage('en')
  })

  it('provides expanded pseudo-localized copy in development', async () => {
    await i18n.changeLanguage('en-XA')
    expect(i18n.t('hero.titleA')).toMatch(/^⟦.*~~~ ⟧$/)
    await i18n.changeLanguage('en')
  })
})
