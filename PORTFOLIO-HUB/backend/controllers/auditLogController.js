const mongoose = require('mongoose')
const AuditLog = require('../models/AuditLog')
const User = require('../models/User')

function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
function parseDate(value, endOfDay = false) {
  if (!value) return null
  if (typeof value !== 'string' || value.length > 40) return false
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999)
  return date
}

async function list(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25))
    const filter = {}
    if (req.query.action !== undefined) {
      if (typeof req.query.action !== 'string' || !/^[a-z][a-z0-9_.-]{1,99}$/.test(req.query.action)) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Action filter is invalid.' } })
      filter.action = req.query.action
    }
    if (req.query.actor !== undefined) {
      if (typeof req.query.actor !== 'string' || req.query.actor.length > 100) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Actor filter is invalid.' } })
      const re = new RegExp(escapeRegex(req.query.actor.trim()), 'i')
      const actors = await User.find({ $or: [{ name: re }, { email: re }, { username: re }] }).select('_id').lean()
      filter.userId = { $in: actors.map(actor => actor._id) }
    }
    const from = parseDate(req.query.from)
    const to = parseDate(req.query.to, true)
    if (from === false || to === false || (from && to && from > to)) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Date range is invalid.' } })
    if (from || to) filter.createdAt = { ...(from && { $gte: from }), ...(to && { $lte: to }) }
    const [logs, total] = await Promise.all([
      AuditLog.find(filter).populate('userId', 'name username role').sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AuditLog.countDocuments(filter),
    ])
    const items = logs.map(log => ({ id: String(log._id), action: log.action, targetType: log.targetType || null, targetId: log.targetId ? String(log.targetId) : null, metadata: log.metadata || {}, ipAddress: log.ipAddress || null, createdAt: log.createdAt, actor: log.userId ? { name: log.userId.name, username: log.userId.username, role: log.userId.role } : null }))
    res.json({ success: true, data: { logs: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
  } catch (error) { next(error) }
}

module.exports = { list }
