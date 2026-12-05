const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, unique: true, index: true },
  username: { type: String, required: true, trim: true, lowercase: true, minlength: 3, maxlength: 30, match: /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/, unique: true, index: true },
  passwordHash: { type: String, required: true, select: false, minlength: 20 },
  role: { type: String, enum: ['admin', 'user'], default: 'user', required: true, index: true },
  status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active', required: true, index: true },
  preferredLanguage: { type: String, enum: ['en', 'te', 'hi'], default: 'en', required: true },
  lastLoginAt: { type: Date, default: null },
  authVersion: { type: Number, default: 0, min: 0, select: false },
  deletedAt: { type: Date, default: null, index: true },
}, { timestamps: true })

module.exports = mongoose.models.User || mongoose.model('User', userSchema)
