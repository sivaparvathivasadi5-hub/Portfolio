const AuditLog = require('../models/AuditLog')

const SECRET_KEY = /password|token|secret|authorization|cookie/i
function assertSafe(value, path = 'metadata', depth = 0) {
  if (depth > 6) throw new Error('Audit metadata nesting is too deep')
  if (!value || typeof value !== 'object') return
  for (const [key, child] of Object.entries(value)) {
    if (SECRET_KEY.test(key)) throw new Error(`Sensitive audit metadata key rejected: ${path}.${key}`)
    assertSafe(child, `${path}.${key}`, depth + 1)
  }
}

async function recordAudit(req, { action, targetType, targetId = null, metadata = {} }) {
  assertSafe(metadata)
  return AuditLog.create({
    userId: req.authUser?.id || null,
    action,
    targetType,
    targetId,
    metadata,
    ipAddress: typeof req.ip === 'string' ? req.ip.slice(0, 64) : undefined,
  })
}

module.exports = { recordAudit }
