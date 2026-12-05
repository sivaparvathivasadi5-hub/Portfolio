import { describe, expect, it } from 'vitest'
import { getSafeAccessUrl, validateDocumentFile } from './documents.js'

describe('document file checks', () => {
  it('validates extension, MIME type, and per-kind size before upload', () => {
    expect(
      validateDocumentFile({ name: 'resume.pdf', type: 'application/pdf', size: 1024 }, 'resume'),
    ).toBeNull()
    expect(
      validateDocumentFile({ name: 'resume.exe', type: 'application/pdf', size: 1024 }, 'resume'),
    ).toBe('fileTypeInvalid')
    expect(
      validateDocumentFile({ name: 'resume.pdf', type: 'text/plain', size: 1024 }, 'resume'),
    ).toBe('fileMimeInvalid')
    expect(
      validateDocumentFile(
        { name: 'photo.png', type: 'image/png', size: 6 * 1024 * 1024 },
        'avatar',
      ),
    ).toBe('fileTooLarge')
  })

  it('accepts only secure signed access URLs', () => {
    expect(getSafeAccessUrl({ accessUrl: 'https://files.example.test/signed' })).toBe(
      'https://files.example.test/signed',
    )
    expect(getSafeAccessUrl({ accessUrl: 'http://files.example.test/file' })).toBeNull()
    expect(
      getSafeAccessUrl({ accessUrl: 'https://user:password@files.example.test/file' }),
    ).toBeNull()
    expect(getSafeAccessUrl({ accessUrl: 'javascript:alert(1)' })).toBeNull()
  })
})
