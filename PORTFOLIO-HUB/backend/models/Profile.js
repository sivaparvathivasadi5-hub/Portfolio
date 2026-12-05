const mongoose = require('mongoose')
const { ownerField, fileSchema } = require('./modelUtils')

const profileSchema = new mongoose.Schema({
  userId: { ...ownerField(), unique: true },
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  headline: { type: String, trim: true, maxlength: 160 },
  phone: { type: String, trim: true, maxlength: 30 },
  location: { type: String, trim: true, maxlength: 120 },
  bio: { type: String, trim: true, maxlength: 3000 },
  profileImage: { type: fileSchema, default: undefined },
  isPhonePublic: { type: Boolean, default: false },
  isEmailPublic: { type: Boolean, default: false },
  isVisible: { type: Boolean, default: true, index: true },
}, { timestamps: true })

module.exports = mongoose.models.Profile || mongoose.model('Profile', profileSchema)
