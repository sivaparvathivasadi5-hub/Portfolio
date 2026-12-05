const mongoose = require('mongoose')

const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  action: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z][a-z0-9_.-]{1,99}$/ },
  targetType: { type: String, trim: true, maxlength: 100 },
  targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  ipAddress: { type: String, trim: true, maxlength: 64 },
  userAgent: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true })
auditLogSchema.index({ createdAt: -1 })
auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 })
auditLogSchema.pre('validate', function rejectSecrets(next) {
  const scan = value => {
    if (!value || typeof value !== 'object') return false
    return Object.entries(value).some(([key, child]) => /password|token|secret|authorization|cookie/i.test(key) || scan(child))
  }
  if (scan(this.metadata)) this.invalidate('metadata', 'Audit metadata cannot contain credentials, tokens, or secrets.')
  next()
})

module.exports = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema)
