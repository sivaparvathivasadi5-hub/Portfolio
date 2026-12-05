import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
  put: vi.fn(),
}))

vi.mock('./apiClient.js', () => ({
  apiClient: { get: mocks.get, post: mocks.post, patch: mocks.patch, delete: mocks.delete },
}))
vi.mock('axios', () => ({ default: { put: mocks.put } }))

import { getDocumentAccessUrl, getDocuments, uploadDocument } from './documents.js'

describe('secure document API plumbing', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requests upload intent, uploads to HTTPS signed URL without cookies, then completes', async () => {
    mocks.post
      .mockResolvedValueOnce({
        data: { uploadUrl: 'https://storage.example.test/signed', uploadId: 'up-1' },
      })
      .mockResolvedValueOnce({ data: { data: { id: 'doc-1', scanStatus: 'pending' } } })
    mocks.put.mockResolvedValue({ status: 200 })
    const file = new File(['resume'], 'resume.pdf', { type: 'application/pdf' })

    const result = await uploadDocument(file, { type: 'resume', visibility: 'private' })

    expect(mocks.post).toHaveBeenNthCalledWith(
      1,
      '/documents/upload-intent',
      {
        filename: 'resume.pdf',
        mimeType: 'application/pdf',
        size: file.size,
        type: 'resume',
        visibility: 'private',
      },
      { signal: undefined },
    )
    expect(mocks.put).toHaveBeenCalledWith(
      'https://storage.example.test/signed',
      file,
      expect.objectContaining({
        withCredentials: false,
        headers: { 'Content-Type': 'application/pdf' },
      }),
    )
    expect(mocks.post).toHaveBeenNthCalledWith(
      2,
      '/documents/complete-upload',
      { uploadId: 'up-1' },
      { signal: undefined },
    )
    expect(result.id).toBe('doc-1')
  })

  it('does not use non-HTTPS signed URLs and does not retain access links in the query layer', async () => {
    mocks.post.mockResolvedValueOnce({
      data: { uploadUrl: 'http://storage.example.test/file', uploadId: 'up-2' },
    })
    const file = new File(['file'], 'doc.pdf', { type: 'application/pdf' })
    await expect(uploadDocument(file, { type: 'document', visibility: 'private' })).rejects.toThrow(
      'INVALID_SIGNED_UPLOAD_URL',
    )
    expect(mocks.put).not.toHaveBeenCalled()
    mocks.post.mockResolvedValueOnce({
      data: { data: { accessUrl: 'https://storage.example.test/short' } },
    })
    await getDocumentAccessUrl('doc-1')
    expect(mocks.post).toHaveBeenCalledWith(
      '/documents/doc-1/access-url',
      {},
      { signal: undefined },
    )
  })

  it('requests paginated document metadata through the authenticated API client', async () => {
    const signal = new AbortController().signal
    mocks.get.mockResolvedValue({ data: { items: [], total: 0 } })
    await getDocuments({ page: 2, pageSize: 8 }, signal)
    expect(mocks.get).toHaveBeenCalledWith('/documents', {
      params: { page: 2, pageSize: 8 },
      signal,
    })
  })
})
