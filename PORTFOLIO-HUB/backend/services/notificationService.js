const Notification = require('../models/Notification')
const User = require('../models/User')

const notificationKeys = Object.freeze({
  'portfolio.approved': ['portfolioApproved', 'portfolioApproved'],
  'portfolio.rejected': ['portfolioRejected', 'portfolioRejected'],
  'account.activated': ['userActivated', 'userActivated'],
  'account.deactivated': ['userDeactivated', 'userDeactivated'],
  'account.suspended': ['userSuspended', 'userSuspended'],
  'portfolio.submitted': ['portfolioSubmitted', 'portfolioSubmitted'],
})

async function createNotification(userId, type, data = {}) {
  const [title, message] = notificationKeys[type] || []
  if (!title) throw new Error(`Unsupported notification type: ${type}`)
  return Notification.create({ userId, type, title, message, data })
}

async function notifyAdmins(type, data = {}) {
  const admins = await User.find({ role: 'admin', status: 'active', deletedAt: null }).select('_id').lean()
  if (!admins.length) return []
  const [title, message] = notificationKeys[type] || []
  if (!title) throw new Error(`Unsupported notification type: ${type}`)
  return Notification.insertMany(admins.map(admin => ({ userId: admin._id, type, title, message, data })))
}

module.exports = { createNotification, notifyAdmins }
