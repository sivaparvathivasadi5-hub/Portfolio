const mongoose = require('mongoose')
const Notification = require('../models/Notification')

function pagination(req) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
  const limit = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 5))
  return { page, limit }
}

async function list(req, res, next) {
  try {
    if (req.query.unread !== undefined && !['true', 'false'].includes(req.query.unread)) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'unread must be true or false.' } })
    const { page, limit } = pagination(req)
    const filter = { userId: req.authUser.id, ...(req.query.unread === 'true' ? { readAt: null } : req.query.unread === 'false' ? { readAt: { $ne: null } } : {}) }
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter).select('type title message data readAt createdAt').sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId: req.authUser.id, readAt: null }),
    ])
    res.json({ success: true, data: { notifications, unreadCount, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
  } catch (error) { next(error) }
}

async function markRead(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_NOTIFICATION_ID', message: 'Notification ID is invalid.' } })
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.authUser.id, readAt: null }, { $set: { readAt: new Date() } }, { new: true }).select('type title message data readAt createdAt').lean()
    if (!notification) {
      const exists = await Notification.exists({ _id: req.params.id, userId: req.authUser.id })
      if (!exists) return res.status(404).json({ success: false, error: { code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' } })
      return res.json({ success: true, data: { notification: null } })
    }
    res.json({ success: true, data: { notification } })
  } catch (error) { next(error) }
}

async function markAllRead(req, res, next) {
  try {
    const result = await Notification.updateMany({ userId: req.authUser.id, readAt: null }, { $set: { readAt: new Date() } })
    res.json({ success: true, data: { modifiedCount: result.modifiedCount } })
  } catch (error) { next(error) }
}

module.exports = { list, markRead, markAllRead }
