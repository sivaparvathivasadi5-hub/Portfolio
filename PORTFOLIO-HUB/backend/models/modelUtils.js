const mongoose = require('mongoose')

const httpUrl = {
  validator(value) {
    if (value == null || value === '') return true
    try {
      const parsed = new URL(value)
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
      return false
    }
  },
  message: '{VALUE} must be a valid http or https URL',
}

const fileSchema = new mongoose.Schema({
  url: { type: String, trim: true, validate: httpUrl },
  publicId: { type: String, trim: true, maxlength: 255 },
  resourceType: { type: String, enum: ['raw', 'image'] },
}, { _id: false })

function ownerField() {
  return { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}

function endAfterStartValidator(value) {
  return !value || !this.startDate || value >= this.startDate
}

module.exports = { httpUrl, fileSchema, ownerField, endAfterStartValidator }
