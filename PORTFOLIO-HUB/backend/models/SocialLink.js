const mongoose = require('mongoose')
const { ownerField, httpUrl } = require('./modelUtils')

const socialLinkSchema = new mongoose.Schema({
  userId: ownerField(),
  type: { type: String, enum: ['github', 'linkedin', 'website', 'other'], required: true },
  label: { type: String, trim: true, maxlength: 80, validate: { validator(value) { return this.type !== 'other' || Boolean(value?.trim()) }, message: 'A label is required for other links' } },
  url: { type: String, required: true, trim: true, validate: [httpUrl, { validator: validateSocialDomain, message: 'URL domain does not match the selected social link type' }] },
}, { timestamps: true })
socialLinkSchema.index({ userId: 1, type: 1 })

module.exports = mongoose.models.SocialLink || mongoose.model('SocialLink', socialLinkSchema)

function validateSocialDomain(value) {
  if (!value) return true
  let hostname
  try { hostname = new URL(value).hostname.toLowerCase() } catch { return false }
  if (this.type === 'github') return hostname === 'github.com' || hostname.endsWith('.github.com')
  if (this.type === 'linkedin') return hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com')
  return true
}
