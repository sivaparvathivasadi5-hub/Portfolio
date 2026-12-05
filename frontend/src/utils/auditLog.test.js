import { describe, expect, it } from 'vitest'
import { auditRecordsToCsv, normalizeAuditRecord } from './auditLog.js'

describe('audit record display and export', () => {
  it('only exposes allowlisted fields and redacts credential-like values', () => {
    const record = normalizeAuditRecord({
      actorName: 'Bearer sensitive-token',
      action: 'profile.updated',
      resource: { type: 'profile', id: 'resource-1' },
      accessToken: 'must-not-appear',
      metadata: { secret: 'also-must-not-appear' },
    })

    expect(record).toEqual({
      actor: '[redacted]',
      action: 'profile.updated',
      resourceType: 'profile',
      resourceId: 'resource-1',
      createdAt: '',
    })
    expect(JSON.stringify(record)).not.toContain('must-not-appear')
    expect(JSON.stringify(record)).not.toContain('sensitive-token')
  })

  it('neutralizes spreadsheet formulas and quotes CSV cells', () => {
    const csv = auditRecordsToCsv(
      [
        {
          actor: '=IMPORT("secret")',
          action: 'profile.updated',
          resourceType: 'profile',
          resourceId: 'a"b',
          createdAt: '2026-12-05T00:00:00Z',
        },
      ],
      ['Actor', 'Action', 'Resource', 'Resource ID', 'Date'],
    )

    expect(csv).toContain(`"'=IMPORT(""secret"")"`)
    expect(csv).toContain('"a""b"')
  })

  it('does not expose identifiers for credential-related resources', () => {
    const record = normalizeAuditRecord({
      resource: { type: 'access_token', id: 'opaque-sensitive-value' },
    })

    expect(record.resourceId).toBe('[redacted]')
  })

  it('redacts opaque credential-like values even when returned as resource IDs', () => {
    const record = normalizeAuditRecord({
      resourceType: 'user',
      resourceId: '0123456789abcdef0123456789abcdef',
    })

    expect(record.resourceId).toBe('[redacted]')
  })
})
