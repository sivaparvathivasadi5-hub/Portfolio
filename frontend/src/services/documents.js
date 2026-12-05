import axios from 'axios'
import { apiClient } from './apiClient.js'

function unwrap(response) {
  return response.data?.data || response.data
}

const signedUrlPattern = /^https:\/\//i

export async function createUploadIntent(payload, signal) {
  return unwrap(await apiClient.post('/documents/upload-intent', payload, { signal }))
}

export async function putSignedUpload(intent, file, { signal, onProgress } = {}) {
  const url = intent.uploadUrl || intent.signedUrl || intent.url
  if (typeof url !== 'string' || !signedUrlPattern.test(url)) {
    throw new Error('INVALID_SIGNED_UPLOAD_URL')
  }
  const response = await axios.put(url, file, {
    headers: { ...(intent.headers || {}), 'Content-Type': file.type },
    signal,
    withCredentials: false,
    onUploadProgress: (event) => {
      if (event.total) onProgress?.(Math.round((event.loaded * 100) / event.total))
    },
  })
  return response.status
}

export async function completeDocumentUpload(uploadId, signal) {
  return unwrap(await apiClient.post('/documents/complete-upload', { uploadId }, { signal }))
}

export async function uploadDocument(file, metadata, { signal, onProgress } = {}) {
  const intent = await createUploadIntent(
    {
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      type: metadata.type,
      visibility: metadata.visibility,
      ...(metadata.versionOf ? { versionOf: metadata.versionOf } : {}),
    },
    signal,
  )
  const uploadId = intent.uploadId || intent.id || intent.documentId
  if (!uploadId) throw new Error('UPLOAD_INTENT_MISSING_ID')
  await putSignedUpload(intent, file, { signal, onProgress })
  return completeDocumentUpload(uploadId, signal)
}

export async function getDocuments(params, signal) {
  return unwrap(await apiClient.get('/documents', { params, signal }))
}

export async function getDocumentForScan(id, signal) {
  // Assumption: GET /documents supports an id filter because the contract has no detail route.
  return unwrap(await apiClient.get('/documents', { params: { id }, signal }))
}

export async function getDocumentVersions(document, signal) {
  if (Array.isArray(document.versions)) return document.versions
  const groupId = document.versionGroupId || document.rootDocumentId || document.id || document._id
  const result = unwrap(
    await apiClient.get('/documents', { params: { versionGroupId: groupId }, signal }),
  )
  return Array.isArray(result) ? result : result?.items || result?.documents || []
}

export async function getDocumentAccessUrl(id, signal) {
  return unwrap(
    await apiClient.post(`/documents/${encodeURIComponent(id)}/access-url`, {}, { signal }),
  )
}

export async function deleteDocument(id) {
  return unwrap(await apiClient.delete(`/documents/${encodeURIComponent(id)}`))
}

// The supplied contract has no document visibility mutation. This PATCH is an explicit API assumption.
export async function updateDocument(id, payload) {
  return unwrap(await apiClient.patch(`/documents/${encodeURIComponent(id)}`, payload))
}

export function normalizeDocumentsPage(result, page = 1, pageSize = 20) {
  const items = Array.isArray(result) ? result : result?.items || result?.documents || []
  const total = Number(result?.total ?? result?.totalCount ?? items.length)
  return {
    items: Array.isArray(items) ? items : [],
    total,
    page: Number(result?.page ?? page),
    pageSize: Number(result?.pageSize ?? pageSize),
    pageCount: Math.max(1, Number(result?.pageCount ?? Math.ceil(total / pageSize))),
  }
}
