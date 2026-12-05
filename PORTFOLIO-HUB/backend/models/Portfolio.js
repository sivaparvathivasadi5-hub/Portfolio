const mongoose = require('mongoose')
const { ownerField } = require('./modelUtils')

const portfolioSchema = new mongoose.Schema({
  userId: { ...ownerField(), unique: true },
  status: { type: String, enum: ['draft', 'submitted', 'approved', 'rejected'], default: 'draft', required: true, index: true },
  isPublished: { type: Boolean, default: false, index: true },
  adminFeedback: { type: String, trim: true, maxlength: 3000, default: '' },
  submittedAt: { type: Date, default: null },
  reviewedAt: { type: Date, default: null },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  publishedAt: { type: Date, default: null },
}, { timestamps: true })
portfolioSchema.index({ status: 1, submittedAt: 1 })
portfolioSchema.index({ isPublished: 1, publishedAt: -1 })

module.exports = mongoose.models.Portfolio || mongoose.model('Portfolio', portfolioSchema)
