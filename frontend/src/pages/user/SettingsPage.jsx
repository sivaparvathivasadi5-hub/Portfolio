import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/AuthContext.jsx'
import { usePreferences } from '@/context/PreferencesContext.jsx'
import { useToast } from '@/context/ToastContext.jsx'
import { Button, Card, Input, Select } from '@/components/ui/index.js'
import { useRequestMyAccountDeletion, useRequestMyDataExport } from '@/hooks/usePhase10.js'

export default function SettingsPage() {
  const { t, i18n } = useTranslation(['user', 'common'])
  const { role, user } = useAuth()
  const { theme, setTheme, setLanguage } = usePreferences()
  const { showToast } = useToast()
  const [deletionPhrase, setDeletionPhrase] = useState('')
  const [deletionAcknowledged, setDeletionAcknowledged] = useState(false)
  const dataExport = useRequestMyDataExport()
  const accountDeletion = useRequestMyAccountDeletion()

  const savePreference = async (operation, errorKey) => {
    try {
      await operation()
    } catch {
      showToast({ title: t(`common:preferences.${errorKey}`), tone: 'error' })
    }
  }

  const requestExport = async () => {
    try {
      await dataExport.mutateAsync()
      showToast({ title: t('settings.exportSuccess'), tone: 'success' })
    } catch {
      showToast({ title: t('settings.requestError'), tone: 'error' })
    }
  }

  const requestDeletion = async (event) => {
    event.preventDefault()
    if (deletionPhrase !== 'DELETE' || !deletionAcknowledged) return
    try {
      await accountDeletion.mutateAsync()
      setDeletionPhrase('')
      setDeletionAcknowledged(false)
      showToast({ title: t('settings.deletionSuccess'), tone: 'success' })
    } catch {
      showToast({ title: t('settings.requestError'), tone: 'error' })
    }
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('settings.eyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {t('settings.title')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('settings.description')}</p>
      </header>

      <Card title={t('settings.accountTitle')}>
        <p className="font-semibold">{user?.name || user?.email}</p>
        {user?.name && <p className="mt-1 text-sm text-muted">{user.email}</p>}
        {role === 'user' && (
          <Link
            to="/app/profile"
            className="mt-4 inline-flex min-h-10 items-center font-semibold text-leaf-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-600"
          >
            {t('settings.editProfile')}
          </Link>
        )}
      </Card>

      <Card
        title={t('settings.preferencesTitle')}
        description={t('settings.preferencesDescription')}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label={t('common:language.label')}
            value={i18n.resolvedLanguage?.split('-')[0] || 'en'}
            onChange={(event) =>
              void savePreference(() => setLanguage(event.target.value), 'languageSaveFailed')
            }
          >
            <option value="en">{t('common:language.names.en')}</option>
            <option value="te">{t('common:language.names.te')}</option>
            <option value="hi">{t('common:language.names.hi')}</option>
          </Select>
          <Select
            label={t('settings.themeLabel')}
            value={theme}
            onChange={(event) =>
              void savePreference(() => setTheme(event.target.value), 'themeSaveFailed')
            }
          >
            <option value="light">{t('settings.themeLight')}</option>
            <option value="dark">{t('settings.themeDark')}</option>
          </Select>
        </div>
      </Card>

      <Card title={t('settings.privacyTitle')}>
        <p className="text-sm leading-6 text-muted">{t('settings.privacyNotice')}</p>
      </Card>

      <Card title={t('settings.exportTitle')} description={t('settings.exportDescription')}>
        <Button onClick={requestExport} disabled={dataExport.isPending}>
          {dataExport.isPending ? t('settings.requesting') : t('settings.exportButton')}
        </Button>
      </Card>

      <Card title={t('settings.deletionTitle')} description={t('settings.deletionDescription')}>
        <form onSubmit={requestDeletion} className="grid gap-4">
          <Input
            label={t('settings.deletionPhraseLabel')}
            value={deletionPhrase}
            onChange={(event) => setDeletionPhrase(event.target.value)}
            autoComplete="off"
            hint={t('settings.deletionPhraseHint')}
          />
          <label className="flex items-start gap-3 text-sm leading-6 text-muted">
            <input
              type="checkbox"
              checked={deletionAcknowledged}
              onChange={(event) => setDeletionAcknowledged(event.target.checked)}
              className="mt-1 size-4 accent-leaf-700"
            />
            <span>{t('settings.deletionAcknowledgement')}</span>
          </label>
          <div>
            <Button
              type="submit"
              variant="danger"
              disabled={
                accountDeletion.isPending || deletionPhrase !== 'DELETE' || !deletionAcknowledged
              }
            >
              {accountDeletion.isPending ? t('settings.requesting') : t('settings.deletionButton')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
