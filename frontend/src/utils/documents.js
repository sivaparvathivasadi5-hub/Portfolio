import { isSafeHttpUrl } from './validators/portfolio.js'

const documentRules = {
  resume: {
    extensions: ['pdf', 'doc', 'docx'],
    mimeTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    maxBytes: 10 * 1024 * 1024,
  },
  certificate: {
    extensions: ['pdf', 'png', 'jpg', 'jpeg', 'webp'],
    mimeTypes: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'],
    maxBytes: 10 * 1024 * 1024,
  },
  document: {
    extensions: ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'webp'],
    mimeTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/png',
      'image/jpeg',
      'image/webp',
    ],
    maxBytes: 10 * 1024 * 1024,
  },
  avatar: {
    extensions: ['png', 'jpg', 'jpeg', 'webp'],
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
    maxBytes: 5 * 1024 * 1024,
  },
  'project-cover': {
    extensions: ['png', 'jpg', 'jpeg', 'webp'],
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
    maxBytes: 5 * 1024 * 1024,
  },
}

export function getDocumentRule(type) {
  return documentRules[type] || documentRules.document
}

export function validateDocumentFile(file, type = 'document') {
  if (!file) return 'fileMissing'
  const rule = getDocumentRule(type)
  const extension = file.name?.split('.').pop()?.toLowerCase()
  if (!extension || !rule.extensions.includes(extension)) return 'fileTypeInvalid'
  if (!file.type || !rule.mimeTypes.includes(file.type.toLowerCase())) return 'fileMimeInvalid'
  if (!Number.isFinite(file.size) || file.size <= 0) return 'fileEmpty'
  if (file.size > rule.maxBytes) return 'fileTooLarge'
  return null
}

export function normalizeDocumentRecord(result) {
  if (!result || typeof result !== 'object') return null
  if (Array.isArray(result)) return result[0] || null
  if (result.document) return result.document
  if (result.item) return result.item
  if (result.items?.length) return result.items[0]
  if (result.documents?.length) return result.documents[0]
  return result
}

export function getDocumentId(document) {
  return document?.id || document?._id || document?.documentId || null
}

export function getSafeAccessUrl(response) {
  const data = normalizeDocumentRecord(response)
  const url = data?.accessUrl || data?.signedUrl || data?.url
  const safeUrl = isSafeHttpUrl(url)
  return safeUrl?.startsWith('https://') ? safeUrl : null
}

export function isPendingScan(document) {
  return ['pending', 'queued', 'scanning', 'processing'].includes(
    String(document?.scanStatus || document?.status || '').toLowerCase(),
  )
}
