const mongoose = require('mongoose')
const { ownerField, httpUrl } = require('./modelUtils')

const certificateFileSchema = new mongoose.Schema({
  url: { type: String, trim: true, validate: httpUrl },
  publicId: { type: String, trim: true, maxlength: 255 },
  originalName: { type: String, trim: true, maxlength: 255 },
  size: { type: Number, min: 1, max: 5 * 1024 * 1024 },
  mimeType: { type: String, enum: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'] },
  resourceType: { type: String, enum: ['raw', 'image'] },
}, { _id: false })

const certificateSchema = new mongoose.Schema({
  userId: ownerField(),
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 180 },
  issuer: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  issueDate: { type: Date },
  credentialUrl: { type: String, trim: true, validate: httpUrl },
  file: { type: certificateFileSchema, default: undefined },
}, { timestamps: true })
certificateSchema.index({ userId: 1, issueDate: -1 })

module.exports = mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema)
