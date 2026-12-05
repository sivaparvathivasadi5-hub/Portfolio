import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, FileDropzone } from '@/components/ui/index.js'
import { useDocumentScan, useDocumentUpload } from '@/hooks/useDocuments.js'
import { getDocumentAccessUrl } from '@/services/documents.js'
import {
  getDocumentId,
  getSafeAccessUrl,
  normalizeDocumentRecord,
  validateDocumentFile,
} from '@/utils/documents.js'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const url = URL.createObjectURL(file)
    image.onload = () => resolve({ image, url })
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('IMAGE_DECODE_FAILED'))
    }
    image.src = url
  })
}

async function cropImage(file, aspectRatio, zoom, horizontal, vertical) {
  const { image, url } = await loadImage(file)
  try {
    const canvas = document.createElement('canvas')
    const outputWidth = aspectRatio === 1 ? 512 : 1200
    const outputHeight = Math.round(outputWidth / aspectRatio)
    canvas.width = outputWidth
    canvas.height = outputHeight
    let sourceWidth = image.naturalWidth
    let sourceHeight = sourceWidth / aspectRatio
    if (sourceHeight > image.naturalHeight) {
      sourceHeight = image.naturalHeight
      sourceWidth = sourceHeight * aspectRatio
    }
    sourceWidth /= zoom
    sourceHeight /= zoom
    const maxX = Math.max(0, image.naturalWidth - sourceWidth)
    const maxY = Math.max(0, image.naturalHeight - sourceHeight)
    const sourceX = (maxX * (horizontal + 100)) / 200
    const sourceY = (maxY * (vertical + 100)) / 200
    const context = canvas.getContext('2d')
    context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      outputWidth,
      outputHeight,
    )
    const croppedBlob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('IMAGE_CROP_FAILED'))),
        'image/jpeg',
        0.9,
      )
    })
    return new File([croppedBlob], `${file.name.replace(/\.[^.]+$/, '')}-cropped.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

function imageErrorKey(error) {
  const status = error?.status || error?.response?.status
  if (status === 401 || status === 403) return 'documentUploadForbidden'
  if (status === 413) return 'fileTooLarge'
  if (status === 422) return 'fileRejectedByServer'
  return 'documentUploadError'
}

export default function ImageCropUpload({
  type,
  documentId,
  onUploaded,
  aspectRatio = 1,
  label,
  hint,
}) {
  const { t } = useTranslation('user')
  const upload = useDocumentUpload()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [remoteUrl, setRemoteUrl] = useState('')
  const [previewError, setPreviewError] = useState('')
  const [imageError, setImageError] = useState('')
  const [cropping, setCropping] = useState(false)
  const [accessAttempt, setAccessAttempt] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [horizontal, setHorizontal] = useState(0)
  const [vertical, setVertical] = useState(0)
  const result = normalizeDocumentRecord(upload.data)
  const resultId = getDocumentId(result)
  const accessDocumentId = documentId || resultId
  const scan = useDocumentScan(accessDocumentId, Boolean(accessDocumentId))
  const scanDocument = normalizeDocumentRecord(scan.data) || result
  const scanStatus = String(scanDocument?.scanStatus || scanDocument?.status || '').toLowerCase()

  useEffect(() => {
    const nextPreview = file ? URL.createObjectURL(file) : ''
    setPreview(nextPreview)
    return () => {
      if (nextPreview) URL.revokeObjectURL(nextPreview)
    }
  }, [file])

  useEffect(() => {
    let active = true
    let timer
    const controller = new AbortController()
    setRemoteUrl('')
    setPreviewError('')
    if (!accessDocumentId || file || scanStatus !== 'clean') return undefined
    getDocumentAccessUrl(accessDocumentId, controller.signal)
      .then((response) => {
        if (!active) return
        const url = getSafeAccessUrl(response)
        if (!url) {
          setPreviewError('documentAccessUnavailable')
          return
        }
        setRemoteUrl(url)
        const expiresAt = normalizeDocumentRecord(response)?.expiresAt
        const delay = expiresAt ? Math.max(0, new Date(expiresAt).getTime() - Date.now()) : 60_000
        timer = window.setTimeout(
          () => {
            setRemoteUrl('')
            setPreviewError('documentAccessExpired')
          },
          Math.min(delay, 5 * 60_000),
        )
      })
      .catch((error) => {
        if (active)
          setPreviewError(
            error.status === 403 ? 'documentAccessForbidden' : 'documentAccessUnavailable',
          )
      })
    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [accessAttempt, accessDocumentId, file, scanStatus])

  const chooseFile = (files) => {
    setImageError('')
    const candidate = files[0]
    const validationError = validateDocumentFile(candidate, type)
    if (validationError) {
      upload.setValidationError(validationError)
      return
    }
    if (candidate.size > MAX_IMAGE_BYTES) {
      upload.setValidationError('fileTooLarge')
      return
    }
    upload.clear()
    setFile(candidate)
    setZoom(1)
    setHorizontal(0)
    setVertical(0)
  }

  const submit = async () => {
    if (!file) return
    setCropping(true)
    try {
      const cropped = await cropImage(file, aspectRatio, zoom, horizontal, vertical)
      const validationError = validateDocumentFile(cropped, type)
      if (validationError) {
        upload.setValidationError(validationError)
        return
      }
      const uploaded = await upload.upload(cropped, { type, visibility: 'private' })
      onUploaded?.(normalizeDocumentRecord(uploaded))
    } catch (error) {
      if (error.message === 'IMAGE_DECODE_FAILED' || error.message === 'IMAGE_CROP_FAILED') {
        setImageError('imageProcessError')
      }
    } finally {
      setCropping(false)
    }
  }

  const previewUrl = preview || remoteUrl
  return (
    <div className="grid gap-4">
      {previewUrl ? (
        <div
          className={`mx-auto overflow-hidden rounded-2xl bg-canvas ${aspectRatio === 1 ? 'size-40 rounded-full' : 'aspect-video w-full max-w-xl'}`}
        >
          <img
            src={previewUrl}
            alt={t('imagePreviewAlt')}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            style={{
              objectPosition: `${50 + horizontal / 2}% ${50 + vertical / 2}%`,
              transform: `scale(${zoom})`,
            }}
          />
        </div>
      ) : documentId ? (
        <p role={previewError ? 'alert' : undefined} className="text-sm text-muted">
          {t(
            previewError ||
              (['rejected', 'infected', 'blocked'].includes(scanStatus)
                ? 'scanStatus.rejected'
                : scanStatus === 'clean'
                  ? 'imagePreviewLoading'
                  : 'scanWaitBeforeAccess'),
          )}
          {previewError && (
            <Button
              className="ml-2"
              variant="secondary"
              onClick={() => setAccessAttempt((value) => value + 1)}
            >
              {t('refreshSecurePreview')}
            </Button>
          )}
        </p>
      ) : null}
      <FileDropzone
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        label={label || t('chooseImage')}
        hint={hint || t('imageRulesHint')}
        disabled={upload.pending || cropping}
        error={upload.validationError ? t(upload.validationError) : undefined}
        onFiles={chooseFile}
      />
      {file && (
        <div className="grid gap-3 rounded-xl border border-line p-4">
          <p className="break-all text-sm font-medium">{file.name}</p>
          <label className="grid gap-1 text-sm">
            <span>{t('cropZoom')}</span>
            <input
              type="range"
              min="1"
              max="2.5"
              step="0.05"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              aria-label={t('cropZoom')}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('cropHorizontal')}</span>
            <input
              type="range"
              min="-100"
              max="100"
              value={horizontal}
              onChange={(event) => setHorizontal(Number(event.target.value))}
              aria-label={t('cropHorizontal')}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('cropVertical')}</span>
            <input
              type="range"
              min="-100"
              max="100"
              value={vertical}
              onChange={(event) => setVertical(Number(event.target.value))}
              aria-label={t('cropVertical')}
            />
          </label>
          <Button onClick={() => void submit()} disabled={upload.pending || cropping}>
            {upload.pending || cropping ? t('uploadingFile') : t('cropAndUpload')}
          </Button>
        </div>
      )}
      {upload.pending && (
        <div className="grid gap-2" aria-live="polite">
          <progress
            className="h-2 w-full accent-leaf-700"
            max="100"
            value={upload.progress}
            aria-label={t('uploadProgress')}
          />
          <span className="text-xs text-muted">{upload.progress}%</span>
          <Button variant="secondary" onClick={upload.cancel}>
            {t('cancelUpload')}
          </Button>
        </div>
      )}
      {(upload.error || imageError) && (
        <p role="alert" className="text-sm text-red-700">
          {t(imageError || imageErrorKey(upload.error))}
        </p>
      )}
      {upload.data && (
        <span aria-live="polite">
          <Badge
            tone={
              scanStatus === 'clean'
                ? 'success'
                : ['rejected', 'infected', 'blocked'].includes(scanStatus)
                  ? 'danger'
                  : 'neutral'
            }
          >
            {scanStatus === 'clean'
              ? t('scanStatus.clean')
              : ['rejected', 'infected', 'blocked'].includes(scanStatus)
                ? t('scanStatus.rejected')
                : scanStatus
                  ? t('scanStatus.pending')
                  : t('scanStatus.unknown')}
          </Badge>
        </span>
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
