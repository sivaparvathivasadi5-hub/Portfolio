const suspiciousCredential =
  /\b(?:bearer\s+\S+|(?:access|refresh)[_-]?token\s*[:=]\s*\S+|eyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}|(?:sk|pk|ghp|gho|github_pat|api[_-]?key)[_-][a-zA-Z0-9_-]{10,})/i

function safeText(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  const text = String(value)
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 200)
  const looksOpaque = text.length >= 32 && /^[a-zA-Z0-9_+/=-]+$/.test(text)
  const isUuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(text)
  return suspiciousCredential.test(text) || (looksOpaque && !isUuid) ? '[redacted]' : text
}

export function normalizeAuditRecord(record = {}) {
  const resourceType = safeText(record.resourceType ?? record.resource?.type)
  const sensitiveResource = /token|secret|credential|password|api[_-]?key/i.test(resourceType)
  return {
    actor: safeText(
      record.actorName ?? (typeof record.actor === 'string' ? record.actor : record.actor?.name),
    ),
    action: safeText(record.action),
    resourceType,
    resourceId: sensitiveResource
      ? '[redacted]'
      : safeText(record.resourceId ?? record.resource?.id),
    createdAt: safeText(record.createdAt ?? record.timestamp),
  }
}

function csvCell(value) {
  let text = safeText(value)
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function auditRecordsToCsv(records, headers) {
  const safeRecords = records.map(normalizeAuditRecord)
  const keys = ['actor', 'action', 'resourceType', 'resourceId', 'createdAt']
  return [
    headers.map(csvCell).join(','),
    ...safeRecords.map((record) => keys.map((key) => csvCell(record[key])).join(',')),
  ].join('\r\n')
}
