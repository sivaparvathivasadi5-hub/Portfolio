const mongoose = require('mongoose')
const { ownerField } = require('./modelUtils')

const skillSchema = new mongoose.Schema({
  userId: ownerField(),
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  proficiency: { type: Number, required: true, min: 0, max: 100 },
  displayOrder: { type: Number, default: 0, min: 0, max: 10000 },
}, { timestamps: true })
skillSchema.index({ userId: 1, displayOrder: 1 })
skillSchema.index({ userId: 1, name: 1 }, { unique: true })

module.exports = mongoose.models.Skill || mongoose.model('Skill', skillSchema)
