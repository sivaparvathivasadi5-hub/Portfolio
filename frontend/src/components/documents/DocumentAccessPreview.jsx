import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Drawer, Skeleton } from '@/components/ui/index.js'
import { useDocumentScan, useDocumentVersions } from '@/hooks/useDocuments.js'
import { getDocumentAccessUrl } from '@/services/documents.js'
import { getDocumentId, getSafeAccessUrl, normalizeDocumentRecord } from '@/utils/documents.js'
import { formatDate } from '@/utils/formatters.js'

function expirationDelay(response) {
  const expiresAt = response?.expiresAt || response?.expires_at
  if (!expiresAt) return 60_000
  const timestamp = new Date(expiresAt).getTime()
  return Number.isNaN(timestamp) ? 60_000 : Math.max(0, timestamp - Date.now())
}

export default function DocumentAccessPreview({ document, open, onClose, startAtHistory = false }) {
  const { t } = useTranslation('user')
  const [showHistory, setShowHistory] = useState(startAtHistory)
  const [activeVersion, setActiveVersion] = useState(document)
  const [accessUrl, setAccessUrl] = useState('')
  const [loadingUrl, setLoadingUrl] = useState(false)
  const [accessError, setAccessError] = useState('')
  const [accessAttempt, setAccessAttempt] = useState(0)
  const activeId = getDocumentId(activeVersion)
  const scanQuery = useDocumentScan(activeId, Boolean(open && activeId && !showHistory))
  const accessDocument = normalizeDocumentRecord(scanQuery.data) || activeVersion
  const scanStatus = String(
    accessDocument?.scanStatus || accessDocument?.status || '',
  ).toLowerCase()
  const canAccess = scanStatus === 'clean'
  const versionsQuery = useDocumentVersions(document, Boolean(open && showHistory))
  const versions = useMemo(() => {
    const list = versionsQuery.data || document?.versions || []
    return Array.isArray(list) ? list : []
  }, [document?.versions, versionsQuery.data])
  const isImage = /^image\/(png|jpeg|webp)$/i.test(
    activeVersion?.mimeType || activeVersion?.contentType || '',
  )

  useEffect(() => {
    setShowHistory(startAtHistory)
    setActiveVersion(document)
  }, [document, startAtHistory])

  useEffect(() => {
    let active = true
    let timer
    const controller = new AbortController()
    setAccessUrl('')
    setAccessError('')
    if (!open || !activeId || showHistory || !canAccess) return undefined
    setLoadingUrl(true)
    getDocumentAccessUrl(activeId, controller.signal)
      .then((response) => {
        if (!active) return
        const url = getSafeAccessUrl(response)
        if (!url) {
          setAccessError('documentAccessUnavailable')
          return
        }
        setAccessUrl(url)
        timer = window.setTimeout(
          () => {
            setAccessUrl('')
            setAccessError('documentAccessExpired')
          },
          Math.min(expirationDelay(response), 5 * 60_000),
        )
      })
      .catch((error) => {
        if (active)
          setAccessError(
            error.status === 403 ? 'documentAccessForbidden' : 'documentAccessUnavailable',
          )
      })
      .finally(() => {
        if (active) setLoadingUrl(false)
      })
    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [accessAttempt, activeId, canAccess, open, showHistory])

  const close = () => {
    setAccessUrl('')
    setActiveVersion(document)
    onClose?.()
  }

  return (
    <Drawer
      open={open}
      onClose={close}
      title={showHistory ? t('versionHistoryTitle') : t('documentPreviewTitle')}
    >
      {!showHistory && document && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="break-all text-sm font-semibold">
            {activeVersion?.filename || activeVersion?.name}
          </p>
          <Button variant="secondary" onClick={() => setShowHistory(true)}>
            {t('versionHistory')}
          </Button>
        </div>
      )}
      {showHistory ? (
        versionsQuery.isLoading ? (
          <div className="grid gap-3" aria-busy="true">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : versionsQuery.isError ? (
          <div className="grid gap-3" role="alert">
            <p className="text-sm text-red-700">{t('documentVersionsError')}</p>
            <Button variant="secondary" onClick={() => void versionsQuery.refetch()}>
              {t('retry')}
            </Button>
          </div>
        ) : versions.length ? (
          <ol className="grid gap-3">
            {versions.map((version, index) => {
              const versionId = getDocumentId(version)
              return (
                <li key={versionId || index} className="rounded-xl border border-line p-3">
                  <p className="break-all text-sm font-semibold">
                    {version.filename ||
                      version.name ||
                      t('documentVersion', { number: index + 1 })}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {t('documentVersionMeta', {
                      version: version.version || index + 1,
                      date: version.createdAt
                        ? formatDate(version.createdAt, { dateStyle: 'medium' })
                        : t('dateUnknown'),
                    })}
                  </p>
                  <Button
                    className="mt-2"
                    variant="secondary"
                    onClick={() => {
                      setActiveVersion(version)
                      setShowHistory(false)
                    }}
                  >
                    {t('previewVersion')}
                  </Button>
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="rounded-xl bg-canvas p-4 text-sm text-muted">{t('noDocumentVersions')}</p>
        )
      ) : scanQuery.isLoading ? (
        <p className="rounded-xl bg-canvas p-4 text-sm text-muted">{t('scanStatus.pending')}</p>
      ) : scanQuery.isError ? (
        <div role="alert" className="grid gap-3">
          <p className="text-sm text-red-700">
            {t(scanQuery.error?.status === 403 ? 'documentAccessForbidden' : 'scanPollError')}
          </p>
          <Button variant="secondary" onClick={() => void scanQuery.refetch()}>
            {t('retry')}
          </Button>
        </div>
      ) : !canAccess ? (
        <p className="rounded-xl bg-canvas p-4 text-sm text-muted">
          {['rejected', 'infected', 'blocked'].includes(scanStatus)
            ? t('scanStatus.rejected')
            : t('scanWaitBeforeAccess')}
        </p>
      ) : loadingUrl ? (
        <Skeleton className="h-56 rounded-xl" />
      ) : accessError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {t(accessError)}
          <Button
            className="mt-3"
            variant="secondary"
            onClick={() => setAccessAttempt((value) => value + 1)}
          >
            {t('refreshSecurePreview')}
          </Button>
        </div>
      ) : accessUrl && isImage ? (
        <img
          className="max-h-[65vh] w-full rounded-xl object-contain"
          src={accessUrl}
          alt={activeVersion?.filename || t('documentPreviewTitle')}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      ) : accessUrl ? (
        <div className="grid gap-3 rounded-xl border border-line p-4">
          <p className="text-sm leading-6 text-muted">{t('safeDownloadDescription')}</p>
          <a
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-leaf-700 px-4 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-600"
            href={accessUrl}
            referrerPolicy="no-referrer"
            download={activeVersion?.filename || true}
          >
            {t('downloadDocument')}
          </a>
        </div>
      ) : document ? (
        <p className="text-sm text-muted">{t('documentAccessUnavailable')}</p>
      ) : (
        <p className="text-sm text-muted">{t('documentNotFound')}</p>
      )}
      {showHistory && (
        <Button className="mt-5" variant="secondary" onClick={() => setShowHistory(false)}>
          {t('backToDocument')}
        </Button>
      )}
    </Drawer>
  )
}
