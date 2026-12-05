const mongoose = require('mongoose')
const { ownerField, fileSchema } = require('./modelUtils')

const resumeSchema = new mongoose.Schema({
  userId: ownerField(),
  file: { type: fileSchema, required: true },
  originalName: { type: String, required: true, trim: true, maxlength: 255 },
  size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
  uploadedAt: { type: Date, default: Date.now, required: true },
  isPublic: { type: Boolean, default: false, index: true },
}, { timestamps: true })
resumeSchema.index({ userId: 1, uploadedAt: -1 })

module.exports = mongoose.models.Resume || mongoose.model('Resume', resumeSchema)
