const mongoose = require('mongoose')
const { ownerField } = require('./modelUtils')

const notificationSchema = new mongoose.Schema({
  userId: ownerField(),
  type: { type: String, required: true, trim: true, lowercase: true, match: /^[a-z][a-z0-9_.-]{1,79}$/ },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  readAt: { type: Date, default: null },
}, { timestamps: true })
notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 })

module.exports = mongoose.models.Notification || mongoose.model('Notification', notificationSchema)
