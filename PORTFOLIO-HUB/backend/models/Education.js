const mongoose = require('mongoose')
const { ownerField, endAfterStartValidator } = require('./modelUtils')

const educationSchema = new mongoose.Schema({
  userId: ownerField(),
  institution: { type: String, required: true, trim: true, minlength: 2, maxlength: 180 },
  qualification: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  fieldOfStudy: { type: String, trim: true, maxlength: 160 },
  startDate: { type: Date },
  endDate: { type: Date, validate: { validator: endAfterStartValidator, message: 'endDate cannot be before startDate' } },
  currentlyStudying: { type: Boolean, default: false },
  description: { type: String, trim: true, maxlength: 3000 },
}, { timestamps: true })
educationSchema.index({ userId: 1, startDate: -1 })

module.exports = mongoose.models.Education || mongoose.model('Education', educationSchema)
