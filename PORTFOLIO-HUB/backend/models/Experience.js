const mongoose = require('mongoose')
const { ownerField, endAfterStartValidator } = require('./modelUtils')

const experienceSchema = new mongoose.Schema({
  userId: ownerField(),
  organization: { type: String, required: true, trim: true, minlength: 2, maxlength: 180 },
  role: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  employmentType: { type: String, enum: ['full-time', 'part-time', 'contract', 'internship', 'freelance', 'temporary', 'other'], default: 'full-time' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, validate: { validator: endAfterStartValidator, message: 'endDate cannot be before startDate' } },
  currentlyWorking: { type: Boolean, default: false },
  description: { type: String, trim: true, maxlength: 4000 },
}, { timestamps: true })
experienceSchema.index({ userId: 1, startDate: -1 })

module.exports = mongoose.models.Experience || mongoose.model('Experience', experienceSchema)
