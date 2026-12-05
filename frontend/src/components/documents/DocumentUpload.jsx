import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button, FileDropzone } from '@/components/ui/index.js'
import { useDocumentScan, useDocumentUpload } from '@/hooks/useDocuments.js'
import { getDocumentId, normalizeDocumentRecord, validateDocumentFile } from '@/utils/documents.js'

function uploadErrorKey(error) {
  const status = error?.status || error?.response?.status
  if (status === 401 || status === 403) return 'documentUploadForbidden'
  if (status === 409) return 'documentUploadConflict'
  if (status === 413) return 'fileTooLarge'
  if (status === 422) return 'fileRejectedByServer'
  if (status === 429) return 'documentUploadRateLimited'
  return 'documentUploadError'
}

export default function DocumentUpload({
  type = 'document',
  visibility = 'private',
  versionOf,
  accept,
  label,
  hint,
  onUploaded,
}) {
  const { t } = useTranslation(['user', 'validation'])
  const client = useQueryClient()
  const uploadState = useDocumentUpload()
  const document = normalizeDocumentRecord(uploadState.data)
  const documentId = getDocumentId(document)
  const scan = useDocumentScan(documentId, Boolean(documentId))
  const latestDocument = normalizeDocumentRecord(scan.data) || document
  const errorKey = uploadState.error ? uploadErrorKey(uploadState.error) : null

  const chooseFile = async (files) => {
    const file = files[0]
    const validationError = validateDocumentFile(file, type)
    if (validationError) {
      uploadState.clear()
      uploadState.setValidationError(validationError)
      return
    }
    try {
      const result = await uploadState.upload(file, { type, visibility, versionOf })
      void client.invalidateQueries({ queryKey: ['documents'] })
      onUploaded?.(normalizeDocumentRecord(result))
    } catch {
      // The hook exposes the normalized error for translated display.
    }
  }

  const scanStatus = String(
    latestDocument?.scanStatus || latestDocument?.status || '',
  ).toLowerCase()
  const allowed =
    type === 'avatar' || type === 'project-cover'
      ? '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp'
      : accept ||
        '.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp'

  return (
    <div className="grid gap-3">
      <FileDropzone
        accept={allowed}
        label={label || t('chooseFile')}
        hint={hint || t('fileRulesHint')}
        disabled={uploadState.pending}
        error={
          uploadState.error
            ? t(errorKey, { ns: 'user' })
            : uploadState.validationError
              ? t(uploadState.validationError, { ns: 'user' })
              : undefined
        }
        onFiles={(files) => void chooseFile(files)}
      />
      {uploadState.pending && (
        <div className="grid gap-2" aria-live="polite">
          <div className="flex justify-between text-xs text-muted">
            <span>{t('uploadingFile')}</span>
            <span>{uploadState.progress}%</span>
          </div>
          <progress
            className="h-2 w-full accent-leaf-700"
            max="100"
            value={uploadState.progress}
            aria-label={t('uploadProgress')}
          />
          <Button variant="secondary" onClick={uploadState.cancel}>
            {t('cancelUpload')}
          </Button>
        </div>
      )}
      {uploadState.data && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3"
          aria-live="polite"
        >
          <span className="text-sm font-medium">
            {latestDocument?.filename || latestDocument?.name || t('uploadedDocument')}
          </span>
          <span className="rounded-full bg-canvas px-2.5 py-1 text-xs font-semibold">
            {scanStatus === 'clean'
              ? t('scanStatus.clean')
              : ['rejected', 'infected', 'blocked'].includes(scanStatus)
                ? t('scanStatus.rejected')
                : scanStatus
                  ? t('scanStatus.pending')
                  : t('scanStatus.unknown')}
          </span>
        </div>
      )}
      {scan.isError && (
        <div className="flex flex-wrap items-center gap-2 text-sm" role="alert">
          <span>{t(scan.error?.status === 403 ? 'documentAccessForbidden' : 'scanPollError')}</span>
          <Button variant="secondary" onClick={() => void scan.refetch()}>
            {t('retry')}
          </Button>
        </div>
      )}
    </div>
  )
}
