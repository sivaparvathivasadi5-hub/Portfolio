import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Pagination,
  Select,
  Skeleton,
  useToast,
} from '@/components/ui/index.js'
import DocumentUpload from '@/components/documents/DocumentUpload.jsx'
import DocumentAccessPreview from '@/components/documents/DocumentAccessPreview.jsx'
import { useDeleteDocument, useDocuments, useUpdateDocument } from '@/hooks/useDocuments.js'
import { getDocumentId, isPendingScan } from '@/utils/documents.js'
import { formatDate, formatNumber } from '@/utils/formatters.js'
import { PortfolioLoadError } from './UserStates.jsx'

const PAGE_SIZE = 8
const UNDO_SECONDS = 5

function formatBytes(value, t) {
  const bytes = Number(value) || 0
  if (bytes < 1024 * 1024)
    return t('fileSizeKb', { size: formatNumber(bytes / 1024, { maximumFractionDigits: 1 }) })
  return t('fileSizeMb', {
    size: formatNumber(bytes / (1024 * 1024), { maximumFractionDigits: 1 }),
  })
}

function scanTone(status) {
  if (status === 'clean') return 'success'
  if (['rejected', 'infected', 'blocked'].includes(status)) return 'danger'
  return 'warning'
}

export default function DocumentsPage() {
  const { t } = useTranslation(['user', 'errors'])
  const { showToast } = useToast()
  const [page, setPage] = useState(1)
  const [typeFilter, setTypeFilter] = useState('')
  const [uploadType, setUploadType] = useState('document')
  const [uploadVisibility, setUploadVisibility] = useState('private')
  const [preview, setPreview] = useState(null)
  const [history, setHistory] = useState(null)
  const [scheduledDelete, setScheduledDelete] = useState(null)
  const [countdown, setCountdown] = useState(UNDO_SECONDS)
  const deleteTimer = useRef(null)
  const tickTimer = useRef(null)
  const query = useDocuments({
    page,
    pageSize: PAGE_SIZE,
    ...(typeFilter ? { type: typeFilter } : {}),
  })
  const resumeQuery = useDocuments({ page: 1, pageSize: 5, type: 'resume' })
  const deleteMutation = useDeleteDocument()
  const updateMutation = useUpdateDocument()
  const documents = query.data?.items || []
  const resume = useMemo(
    () => (resumeQuery.data?.items || []).find((item) => !item.deletedAt && !item.isDeleted),
    [resumeQuery.data?.items],
  )

  useEffect(
    () => () => {
      window.clearTimeout(deleteTimer.current)
      window.clearInterval(tickTimer.current)
    },
    [],
  )

  const scheduleDelete = (document) => {
    window.clearTimeout(deleteTimer.current)
    window.clearInterval(tickTimer.current)
    setScheduledDelete(document)
    setCountdown(UNDO_SECONDS)
    let seconds = UNDO_SECONDS
    tickTimer.current = window.setInterval(() => {
      seconds -= 1
      setCountdown(Math.max(seconds, 0))
    }, 1000)
    deleteTimer.current = window.setTimeout(async () => {
      window.clearInterval(tickTimer.current)
      try {
        await deleteMutation.mutateAsync(getDocumentId(document))
        showToast({ title: t('documentDeleted'), tone: 'success' })
      } catch (error) {
        showToast({
          title: error.status === 403 ? t('documentAccessForbidden') : t('documentDeleteError'),
          tone: 'error',
        })
      } finally {
        setScheduledDelete(null)
      }
    }, UNDO_SECONDS * 1000)
  }

  const undoDelete = () => {
    window.clearTimeout(deleteTimer.current)
    window.clearInterval(tickTimer.current)
    setScheduledDelete(null)
  }

  const changeVisibility = async (document) => {
    const id = getDocumentId(document)
    const nextVisibility =
      document.visibility === 'public' || document.isPublic ? 'private' : 'public'
    try {
      await updateMutation.mutateAsync({
        id,
        payload: { visibility: nextVisibility, isPublic: nextVisibility === 'public' },
      })
      showToast({
        title: t(
          nextVisibility === 'public' ? 'documentVisibilityPublic' : 'documentVisibilityPrivate',
        ),
        tone: 'success',
      })
    } catch (error) {
      showToast({
        title: error.status === 403 ? t('documentAccessForbidden') : t('documentVisibilityError'),
        tone: 'error',
      })
    }
  }

  const openDocument = (document, showVersions = false) => {
    setPreview(null)
    setHistory(null)
    if (showVersions) setHistory(document)
    else setPreview(document)
  }

  const scanLabel = (document) => {
    const status = String(document.scanStatus || document.status || '').toLowerCase()
    if (isPendingScan(document)) return t('scanStatus.pending')
    if (status === 'clean') return t('scanStatus.clean')
    if (['rejected', 'infected', 'blocked'].includes(status)) return t('scanStatus.rejected')
    return t('scanStatus.unknown')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('documentsEyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {t('documentsTitle')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('documentsDescription')}</p>
      </header>

      <Card title={t('resumeManagerTitle')} description={t('resumeManagerDescription')}>
        {resumeQuery.isLoading ? (
          <Skeleton className="h-24" aria-busy="true" />
        ) : resumeQuery.isError ? (
          <PortfolioLoadError onRetry={() => void resumeQuery.refetch()} />
        ) : resume ? (
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0">
              <p className="break-all font-semibold">{resume.filename || resume.name}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge
                  tone={scanTone(String(resume.scanStatus || resume.status || '').toLowerCase())}
                >
                  {scanLabel(resume)}
                </Badge>
                <span className="text-xs text-muted">{formatBytes(resume.size, t)}</span>
                <span className="text-xs text-muted">
                  {resume.visibility === 'public' || resume.isPublic
                    ? t('visibilityPublicShort')
                    : t('visibilityPrivateShort')}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={String(resume.scanStatus || resume.status).toLowerCase() !== 'clean'}
                onClick={() => openDocument(resume)}
              >
                {String(resume.scanStatus || resume.status).toLowerCase() === 'clean'
                  ? t('downloadDocument')
                  : t('scanWaitBeforeAccess')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => void changeVisibility(resume)}
                disabled={updateMutation.isPending}
              >
                {resume.visibility === 'public' || resume.isPublic
                  ? t('hidePublic')
                  : t('showPublic')}
              </Button>
            </div>
            <div className="sm:col-span-2">
              <DocumentUpload
                type="resume"
                versionOf={getDocumentId(resume)}
                label={t('replaceResume')}
                hint={t('resumeVersionHint')}
                onUploaded={() =>
                  showToast({ title: t('documentUploadComplete'), tone: 'success' })
                }
              />
            </div>
          </div>
        ) : (
          <DocumentUpload
            type="resume"
            label={t('uploadResume')}
            hint={t('fileRulesHint')}
            onUploaded={() => showToast({ title: t('documentUploadComplete'), tone: 'success' })}
          />
        )}
      </Card>

      <Card title={t('uploadDocumentTitle')} description={t('uploadDocumentDescription')}>
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <Select
            label={t('documentType')}
            value={uploadType}
            onChange={(event) => setUploadType(event.target.value)}
          >
            <option value="document">{t('documentTypeLabel.document')}</option>
            <option value="resume">{t('documentTypeLabel.resume')}</option>
            <option value="certificate">{t('documentTypeLabel.certificate')}</option>
          </Select>
          <Select
            label={t('documentVisibility')}
            value={uploadVisibility}
            onChange={(event) => setUploadVisibility(event.target.value)}
          >
            <option value="private">{t('visibilityPrivateShort')}</option>
            <option value="public">{t('visibilityPublicShort')}</option>
          </Select>
        </div>
        <DocumentUpload
          type={uploadType}
          visibility={uploadVisibility}
          onUploaded={() => showToast({ title: t('documentUploadComplete'), tone: 'success' })}
        />
      </Card>

      {scheduledDelete && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-900 dark:bg-amber-950"
          role="status"
          aria-live="polite"
        >
          <p>
            {t('deleteUndoCountdown', {
              name: scheduledDelete.filename || scheduledDelete.name,
              seconds: countdown,
            })}
          </p>
          <Button variant="secondary" onClick={undoDelete}>
            {t('undoDelete')}
          </Button>
        </div>
      )}

      <Card title={t('documentsLibraryTitle')} description={t('documentsLibraryDescription')}>
        <div className="mb-4 max-w-xs">
          <Select
            label={t('filterDocumentType')}
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('allDocumentTypes')}</option>
            <option value="document">{t('documentTypeLabel.document')}</option>
            <option value="resume">{t('documentTypeLabel.resume')}</option>
            <option value="certificate">{t('documentTypeLabel.certificate')}</option>
            <option value="avatar">{t('documentTypeLabel.avatar')}</option>
            <option value="project-cover">{t('documentTypeLabel.cover')}</option>
          </Select>
        </div>
        {query.isLoading ? (
          <ul className="grid gap-3 md:grid-cols-2" aria-busy="true">
            {[1, 2, 3, 4].map((item) => (
              <li key={item}>
                <Skeleton className="h-32" />
              </li>
            ))}
          </ul>
        ) : query.isError ? (
          <PortfolioLoadError onRetry={() => void query.refetch()} />
        ) : documents.length === 0 ? (
          <EmptyState
            title={t('documentsEmptyTitle')}
            description={t('documentsEmptyDescription')}
          />
        ) : (
          <>
            <ul className="grid gap-3 md:grid-cols-2">
              {documents.map((document) => {
                const id = getDocumentId(document)
                const status = String(document.scanStatus || document.status || '').toLowerCase()
                const isPublic = document.visibility === 'public' || document.isPublic === true
                return (
                  <li key={id} className="rounded-2xl border border-line p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="break-all font-semibold">
                          {document.filename || document.name || t('unnamedDocument')}
                        </h2>
                        <p className="mt-1 text-xs text-muted">
                          {t(`documentTypeLabel.${document.type}`, {
                            defaultValue: document.type || t('documentTypeLabel.document'),
                          })}{' '}
                          · {formatBytes(document.size, t)}
                        </p>
                      </div>
                      <Badge tone={scanTone(status)}>{scanLabel(document)}</Badge>
                    </div>
                    <p className="mt-3 text-xs text-muted">
                      {t('documentVersionMeta', {
                        version: document.version || 1,
                        date: document.createdAt
                          ? formatDate(document.createdAt, { dateStyle: 'medium' })
                          : t('dateUnknown'),
                      })}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-muted">
                        {isPublic ? t('visibilityPublicShort') : t('visibilityPrivateShort')}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          className="min-h-9 px-3 py-1.5"
                          variant="secondary"
                          disabled={status !== 'clean'}
                          onClick={() => openDocument(document)}
                        >
                          {status === 'clean' ? t('previewOrDownload') : t('scanWaitBeforeAccess')}
                        </Button>
                        <Button
                          className="min-h-9 px-3 py-1.5"
                          variant="secondary"
                          onClick={() => openDocument(document, true)}
                        >
                          {t('versionHistory')}
                        </Button>
                        <Button
                          className="min-h-9 px-3 py-1.5"
                          variant="secondary"
                          onClick={() => void changeVisibility(document)}
                          disabled={updateMutation.isPending}
                        >
                          {isPublic ? t('hidePublic') : t('showPublic')}
                        </Button>
                        <Button
                          className="min-h-9 px-3 py-1.5"
                          variant="danger"
                          onClick={() => scheduleDelete(document)}
                        >
                          {t('delete')}
                        </Button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
            <Pagination
              page={page}
              pageCount={query.data?.pageCount || 1}
              onPageChange={setPage}
              label={t('pagination')}
              previousLabel={t('previous')}
              nextLabel={t('next')}
            />
          </>
        )}
      </Card>

      <DocumentAccessPreview
        document={preview}
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
      />
      <DocumentAccessPreview
        document={history}
        open={Boolean(history)}
        onClose={() => setHistory(null)}
        startAtHistory
      />
    </div>
  )
}
