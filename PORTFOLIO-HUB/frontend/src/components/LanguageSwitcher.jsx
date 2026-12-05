import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext.jsx'

export default function LanguageSwitcher({ compact = false }) {
  const { t, i18n } = useTranslation('common')
  const { setPreferredLanguage } = useAuth()
  const [error, setError] = useState(false)
  const [saving, setSaving] = useState(false)
  async function change(event) {
    setError(false); setSaving(true)
    try { await setPreferredLanguage(event.target.value) }
    catch { setError(true) }
    finally { setSaving(false) }
  }
  return <label className={`language-switcher${compact ? ' compact' : ''}`}>
    <span>{t('language')}</span>
    <select aria-label={t('language')} value={i18n.resolvedLanguage || 'en'} onChange={change} disabled={saving}>
      {['en', 'te', 'hi'].map(language => <option key={language} value={language}>{t(`languages.${language}`)}</option>)}
    </select>
    {error && <small role="status">{t('user:languageSaveFailed')}</small>}
  </label>
}
