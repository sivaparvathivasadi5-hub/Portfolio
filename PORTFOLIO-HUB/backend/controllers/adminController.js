const crypto = require('crypto')
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Portfolio = require('../models/Portfolio')
const { recordAudit } = require('../services/auditService')
const { createNotification } = require('../services/notificationService')

const SAFE_USER_FIELDS = 'name email username role status preferredLanguage lastLoginAt createdAt updatedAt'
const MANAGED_USER = { role: 'user', deletedAt: null }

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, username: user.username, role: user.role, status: user.status, preferredLanguage: user.preferredLanguage, lastLoginAt: user.lastLoginAt, createdAt: user.createdAt, updatedAt: user.updatedAt }
}

function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
async function getDashboard(req, res, next) {
  try {
    const [userStats, portfolioStats] = await Promise.all([
      User.aggregate([{ $match: MANAGED_USER }, { $group: { _id: null, totalUsers: { $sum: 1 }, activeUsers: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } }, inactiveUsers: { $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] } }, suspendedUsers: { $sum: { $cond: [{ $eq: ['$status', 'suspended'] }, 1, 0] } } } }]),
      Portfolio.aggregate([
        { $lookup: { from: User.collection.name, localField: 'userId', foreignField: '_id', as: 'owner' } },
        { $unwind: '$owner' }, { $match: { 'owner.deletedAt': null, 'owner.role': 'user' } },
        { $group: { _id: null, totalPortfolios: { $sum: 1 }, pendingReviews: { $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] } }, approvedPortfolios: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } }, rejectedPortfolios: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } } } },
      ]),
    ])
    res.json({ success: true, data: { ...(userStats[0] || { totalUsers: 0, activeUsers: 0, inactiveUsers: 0, suspendedUsers: 0 }), ...(portfolioStats[0] || { totalPortfolios: 0, pendingReviews: 0, approvedPortfolios: 0, rejectedPortfolios: 0 }) } })
  } catch (error) { next(error) }
}

async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10))
    const query = { ...MANAGED_USER }
    if (req.query.status && !['active', 'inactive', 'suspended'].includes(req.query.status)) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid status filter.' } })
    if (req.query.search !== undefined && typeof req.query.search !== 'string') return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Search must be a single text value.' } })
    if (req.query.status) query.status = req.query.status
    if (req.query.search?.trim()) {
      const search = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i')
      query.$or = [{ name: search }, { email: search }]
    }
    const [users, total] = await Promise.all([
      User.find(query).select(SAFE_USER_FIELDS).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(query),
    ])
    res.json({ success: true, data: { users, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
  } catch (error) { next(error) }
}

async function createUser(req, res, next) {
  let createdUser
  try {
    const temporaryPassword = crypto.randomBytes(12).toString('base64url')
    const passwordHash = await bcrypt.hash(temporaryPassword, 12)
    createdUser = await User.create({ name: req.body.name, email: req.body.email, username: req.body.username, passwordHash, role: 'user', status: req.body.status || 'active' })
    await Profile.create({ userId: createdUser._id, fullName: createdUser.name })
    await Portfolio.create({ userId: createdUser._id, status: 'draft', isPublished: false })
    await recordAudit(req, { action: 'user.created', targetType: 'user', targetId: createdUser._id, metadata: { username: createdUser.username, email: createdUser.email } })
    res.status(201).json({ success: true, data: { user: safeUser(createdUser), temporaryPassword } })
  } catch (error) {
    if (createdUser?._id) {
      await Promise.all([User.deleteOne({ _id: createdUser._id }), Profile.deleteOne({ userId: createdUser._id }), Portfolio.deleteOne({ userId: createdUser._id })]).catch(() => {})
    }
    next(error)
  }
}

async function getUser(req, res, next) {
  try {
    const user = await User.findOne({ _id: req.params.id, ...MANAGED_USER }).select(SAFE_USER_FIELDS).lean()
    if (!user) return res.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found.' } })
    const [profile, portfolio] = await Promise.all([Profile.findOne({ userId: user._id }).lean(), Portfolio.findOne({ userId: user._id }).lean()])
    res.json({ success: true, data: { user, profile, portfolio } })
  } catch (error) { next(error) }
}

async function updateUser(req, res, next) {
  try {
    const updates = Object.fromEntries(['name', 'email', 'username'].filter(field => req.body[field] !== undefined).map(field => [field, req.body[field]]))
    if (!Object.keys(updates).length) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide at least one editable user field.' } })
    const user = await User.findOneAndUpdate({ _id: req.params.id, ...MANAGED_USER }, { $set: updates }, { new: true, runValidators: true }).select(SAFE_USER_FIELDS)
    if (!user) return res.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found.' } })
    await recordAudit(req, { action: 'user.updated', targetType: 'user', targetId: user._id, metadata: { changedFields: Object.keys(updates), username: user.username } })
    res.json({ success: true, data: { user: safeUser(user) } })
  } catch (error) { next(error) }
}

async function updateUserStatus(req, res, next) {
  try {
    if (req.params.id === req.authUser.id && req.body.status !== 'active') return res.status(400).json({ success: false, error: { code: 'CANNOT_DISABLE_SELF', message: 'You cannot deactivate or suspend your own administrator account.' } })
    const previous = await User.findOne({ _id: req.params.id, ...MANAGED_USER }).select('status username').lean()
    const user = await User.findOneAndUpdate({ _id: req.params.id, ...MANAGED_USER }, { $set: { status: req.body.status }, $inc: { authVersion: 1 } }, { new: true, runValidators: true }).select(SAFE_USER_FIELDS)
    if (!user) return res.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found.' } })
    if (previous && previous.status !== user.status) {
      await recordAudit(req, { action: 'user.status_changed', targetType: 'user', targetId: user._id, metadata: { from: previous.status, to: user.status, username: user.username } })
      const notificationType = user.status === 'active' ? 'account.activated' : user.status === 'inactive' ? 'account.deactivated' : 'account.suspended'
      await createNotification(user._id, notificationType, { name: user.name })
    }
    res.json({ success: true, data: { user: safeUser(user) } })
  } catch (error) { next(error) }
}

async function deleteUser(req, res, next) {
  try {
    if (req.params.id === req.authUser.id) return res.status(400).json({ success: false, error: { code: 'CANNOT_DELETE_SELF', message: 'You cannot delete your own administrator account.' } })
    const user = await User.findOneAndUpdate({ _id: req.params.id, ...MANAGED_USER }, { $set: { deletedAt: new Date(), status: 'inactive' }, $inc: { authVersion: 1 } }, { new: true })
    if (!user) return res.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found.' } })
    await recordAudit(req, { action: 'user.soft_deleted', targetType: 'user', targetId: user._id, metadata: { username: user.username } })
    await createNotification(user._id, 'account.deactivated', { name: user.name })
    res.json({ success: true, message: 'User was soft-deleted.' })
  } catch (error) { next(error) }
}

async function resetPassword(req, res, next) {
  try {
    const user = await User.findOne({ _id: req.params.id, ...MANAGED_USER }).select('+authVersion')
    if (!user) return res.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found.' } })
    const temporaryPassword = crypto.randomBytes(12).toString('base64url')
    user.passwordHash = await bcrypt.hash(temporaryPassword, 12)
    user.authVersion += 1
    await user.save()
    await recordAudit(req, { action: 'user.password_reset', targetType: 'user', targetId: user._id, metadata: { username: user.username, sessionsRevoked: true } })
    res.json({ success: true, data: { user: safeUser(user), temporaryPassword }, message: 'Temporary password generated. It will not be shown again.' })
  } catch (error) { next(error) }
}

function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_USER_ID', message: 'User ID is invalid.' } })
  next()
}

module.exports = { getDashboard, listUsers, createUser, getUser, updateUser, updateUserStatus, deleteUser, resetPassword, validateObjectId }
