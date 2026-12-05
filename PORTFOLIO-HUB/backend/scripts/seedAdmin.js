require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const connectDatabase = require('../config/db')
const User = require('../models/User')

async function seedAdmin() {
  const name = process.env.ADMIN_NAME?.trim()
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!name || !email || !password) throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in backend/.env')
  if (name.length < 2 || name.length > 100) throw new Error('ADMIN_NAME must be between 2 and 100 characters')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('ADMIN_EMAIL must be a valid email address')
  if (password.length < 12 || password.length > 72) throw new Error('ADMIN_PASSWORD must be between 12 and 72 characters')
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI must be set in backend/.env')

  await connectDatabase(process.env.MONGODB_URI)
  await User.init()

  const existingUser = await User.findOne({ email }).select('+passwordHash')
  if (existingUser) {
    if (existingUser.role !== 'admin') throw new Error('ADMIN_EMAIL belongs to a non-admin account; refusing to change its role')
    console.log(`Admin ${email} already exists; no changes made.`)
    return
  }

  const existingAdmin = await User.exists({ role: 'admin' })
  if (existingAdmin) throw new Error('An admin already exists with a different email; refusing to create another bootstrap admin')

  const passwordHash = await bcrypt.hash(password, 12)
  const usernameBase = email.split('@')[0].toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 24)
  const username = `${usernameBase || 'admin'}-${Math.random().toString(36).slice(2, 7)}`.slice(0, 30)
  await User.create({ name, email, username, passwordHash, role: 'admin', status: 'active' })
  console.log(`Admin ${email} created.`)
}

seedAdmin()
  .catch((error) => {
    console.error(`Admin seed failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  })
