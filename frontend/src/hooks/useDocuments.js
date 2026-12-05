import React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteDocument,
  getDocumentForScan,
  getDocuments,
  getDocumentVersions,
  normalizeDocumentsPage,
  updateDocument,
  uploadDocument,
} from '@/services/documents.js'

export const documentKeys = {
  list: (params = {}) => ['documents', params],
  scan: (id) => ['documents', 'scan', id],
  versions: (id) => ['documents', 'versions', id],
}

function documentStatus(result) {
  const record =
    result?.document ||
    result?.item ||
    result?.items?.[0] ||
    result?.documents?.[0] ||
    (Array.isArray(result) ? result[0] : null) ||
    result
  return String(record?.scanStatus || record?.status || '').toLowerCase()
}

function isStillScanning(status) {
  return ['pending', 'queued', 'scanning', 'processing'].includes(status)
}

export function useDocuments(params) {
  return useQuery({
    queryKey: documentKeys.list(params),
    queryFn: async ({ signal }) =>
      normalizeDocumentsPage(await getDocuments(params, signal), params.page, params.pageSize),
    placeholderData: (previous) => previous,
    refetchInterval: (query) =>
      query.state.data?.items?.some((item) => isStillScanning(documentStatus(item))) ? 2500 : false,
  })
}

export function useDocumentScan(id, enabled = true) {
  return useQuery({
    queryKey: documentKeys.scan(id),
    queryFn: ({ signal }) => getDocumentForScan(id, signal),
    enabled: Boolean(enabled && id),
    retry: false,
    refetchInterval: (query) => (isStillScanning(documentStatus(query.state.data)) ? 2500 : false),
  })
}

export function useDocumentVersions(document, enabled) {
  const id = document?.id || document?._id
  return useQuery({
    queryKey: documentKeys.versions(id),
    queryFn: ({ signal }) => getDocumentVersions(document, signal),
    enabled: Boolean(enabled && id),
    retry: false,
  })
}

export function useDocumentUpload() {
  const [state, setState] = React.useState({
    progress: 0,
    pending: false,
    error: null,
    validationError: null,
    data: null,
  })
  const controllerRef = React.useRef(null)
  const upload = React.useCallback(async (file, metadata) => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setState({ progress: 0, pending: true, error: null, validationError: null, data: null })
    try {
      const data = await uploadDocument(file, metadata, {
        signal: controller.signal,
        onProgress: (progress) => setState((current) => ({ ...current, progress })),
      })
      setState({ progress: 100, pending: false, error: null, validationError: null, data })
      return data
    } catch (error) {
      setState({
        progress: 0,
        pending: false,
        error: error.name === 'AbortError' || error.code === 'ERR_CANCELED' ? null : error,
        validationError: null,
        data: null,
      })
      throw error
    }
  }, [])
  const cancel = React.useCallback(() => controllerRef.current?.abort(), [])
  React.useEffect(() => () => controllerRef.current?.abort(), [])
  return {
    ...state,
    upload,
    cancel,
    setValidationError: (validationError) =>
      setState({ progress: 0, pending: false, error: null, validationError, data: null }),
    clear: () =>
      setState({ progress: 0, pending: false, error: null, validationError: null, data: null }),
  }
}

export function useDeleteDocument() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => client.invalidateQueries({ queryKey: ['documents'] }),
  })
}

export function useUpdateDocument() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => updateDocument(id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: ['documents'] }),
  })
}
