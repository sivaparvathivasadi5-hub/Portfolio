const mongoose = require('mongoose')
const { ownerField, fileSchema, httpUrl, endAfterStartValidator } = require('./modelUtils')

const projectSchema = new mongoose.Schema({
  userId: ownerField(),
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 5000 },
  technologies: { type: [{ type: String, trim: true, maxlength: 60 }], default: [], validate: { validator: values => values.length <= 30, message: 'A project can have at most 30 technologies' } },
  githubUrl: { type: String, trim: true, validate: httpUrl },
  liveUrl: { type: String, trim: true, validate: httpUrl },
  startDate: { type: Date },
  endDate: { type: Date, validate: { validator: endAfterStartValidator, message: 'endDate cannot be before startDate' } },
  image: { type: fileSchema, default: undefined },
  isFeatured: { type: Boolean, default: false, index: true },
}, { timestamps: true })
projectSchema.index({ userId: 1, isFeatured: -1, createdAt: -1 })

module.exports = mongoose.models.Project || mongoose.model('Project', projectSchema)
