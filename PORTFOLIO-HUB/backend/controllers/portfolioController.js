const mongoose = require('mongoose')
const Portfolio = require('../models/Portfolio')
const User = require('../models/User')
const { getPortfolioContent, getRequirements } = require('../services/portfolioService')
const { recordAudit } = require('../services/auditService')
const { createNotification, notifyAdmins } = require('../services/notificationService')

async function getUserStatus(req, res, next) {
  try {
    let portfolio = await Portfolio.findOne({ userId: req.authUser.id })
    if (!portfolio) portfolio = await Portfolio.create({ userId: req.authUser.id })
    const content = await getPortfolioContent(req.authUser.id)
    res.json({ success: true, data: { portfolio, requirements: getRequirements(content), content } })
  } catch (error) { next(error) }
}

async function submitForReview(req, res, next) {
  try {
    let portfolio = await Portfolio.findOne({ userId: req.authUser.id })
    if (!portfolio) portfolio = new Portfolio({ userId: req.authUser.id })
    if (!['draft', 'rejected'].includes(portfolio.status)) return res.status(409).json({ success: false, error: { code: 'INVALID_PORTFOLIO_TRANSITION', message: `A ${portfolio.status} portfolio cannot be submitted. Only draft or rejected portfolios can be submitted.` } })
    const content = await getPortfolioContent(req.authUser.id)
    const requirements = getRequirements(content)
    if (!requirements.ready) return res.status(422).json({ success: false, error: { code: 'PORTFOLIO_INCOMPLETE', message: 'Complete the required checklist before submitting.', details: requirements.items } })
    if (portfolio.isNew) await portfolio.save()
    const submitted = await Portfolio.findOneAndUpdate(
      { userId: req.authUser.id, status: { $in: ['draft', 'rejected'] } },
      { $set: { status: 'submitted', isPublished: false, publishedAt: null, adminFeedback: '', submittedAt: new Date(), reviewedAt: null, reviewedBy: null } },
      { new: true, runValidators: true },
    )
    if (!submitted) {
      const latest = await Portfolio.findOne({ userId: req.authUser.id }).select('status').lean()
      return res.status(409).json({ success: false, error: { code: 'INVALID_PORTFOLIO_TRANSITION', message: `A ${latest?.status || 'missing'} portfolio cannot be submitted. Only draft or rejected portfolios can be submitted.` } })
    }
    await notifyAdmins('portfolio.submitted', { ownerName: req.authUser.name, username: req.authUser.username })
    res.json({ success: true, data: { portfolio: submitted, requirements } })
  } catch (error) { next(error) }
}

async function listPortfolios(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20))
    const status = req.query.status || 'all'
    if (!['all', 'pending', 'submitted', 'approved', 'rejected', 'draft'].includes(status)) return res.status(400).json({ success: false, error: { code: 'INVALID_STATUS_FILTER', message: 'Choose pending, approved, rejected, draft, or all.' } })
    const filter = {}
    if (status === 'pending' || status === 'submitted') filter.status = 'submitted'
    else if (status !== 'all') filter.status = status
    if (req.query.search !== undefined && typeof req.query.search !== 'string') return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Search must be a single text value.' } })
    const ownerFilter = { role: 'user', deletedAt: null }
    if (req.query.search?.trim()) {
      const escaped = req.query.search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      ownerFilter.$or = [{ name: new RegExp(escaped, 'i') }, { email: new RegExp(escaped, 'i') }, { username: new RegExp(escaped, 'i') }]
    }
    const matchingUsers = await User.find(ownerFilter).select('_id').lean()
    filter.userId = { $in: matchingUsers.map(user => user._id) }
    const [portfolios, total] = await Promise.all([
      Portfolio.find(filter).populate('userId', 'name email username').sort({ submittedAt: -1, updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Portfolio.countDocuments(filter),
    ])
    res.json({ success: true, data: { portfolios, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
  } catch (error) { next(error) }
}

async function getPortfolioDetails(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_PORTFOLIO_ID', message: 'Portfolio ID is invalid.' } })
    const portfolio = await Portfolio.findById(req.params.id).populate('userId', 'name email username status').lean()
    if (!portfolio || !portfolio.userId || portfolio.userId.role === 'admin') return res.status(404).json({ success: false, error: { code: 'PORTFOLIO_NOT_FOUND', message: 'Portfolio not found.' } })
    const content = await getPortfolioContent(portfolio.userId._id, { includePrivateResume: true })
    res.json({ success: true, data: { portfolio, content } })
  } catch (error) { next(error) }
}

async function reviewPortfolio(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_PORTFOLIO_ID', message: 'Portfolio ID is invalid.' } })
    const { status, feedback } = req.body
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ success: false, error: { code: 'INVALID_REVIEW_STATUS', message: 'Review status must be approved or rejected.' } })
    const adminFeedback = typeof feedback === 'string' ? feedback.trim() : ''
    if (status === 'rejected' && !adminFeedback) return res.status(400).json({ success: false, error: { code: 'FEEDBACK_REQUIRED', message: 'Add feedback when rejecting a portfolio.' } })
    if (adminFeedback.length > 3000) return res.status(400).json({ success: false, error: { code: 'FEEDBACK_TOO_LONG', message: 'Feedback must be 3000 characters or fewer.' } })
    const updates = { status, adminFeedback, reviewedAt: new Date(), reviewedBy: req.authUser.id }
    if (status === 'rejected') { updates.isPublished = false; updates.publishedAt = null }
    const portfolio = await Portfolio.findOneAndUpdate({ _id: req.params.id, status: 'submitted' }, { $set: updates }, { new: true, runValidators: true })
    if (!portfolio) {
      const existing = await Portfolio.findById(req.params.id).select('status').lean()
      if (!existing) return res.status(404).json({ success: false, error: { code: 'PORTFOLIO_NOT_FOUND', message: 'Portfolio not found.' } })
      return res.status(409).json({ success: false, error: { code: 'INVALID_PORTFOLIO_TRANSITION', message: `Only submitted portfolios can be reviewed. Current status: ${existing.status}.` } })
    }
    await recordAudit(req, { action: 'portfolio.reviewed', targetType: 'portfolio', targetId: portfolio._id, metadata: { status, feedbackProvided: Boolean(adminFeedback) } })
    await createNotification(portfolio.userId, status === 'approved' ? 'portfolio.approved' : 'portfolio.rejected', status === 'rejected' ? { feedback: adminFeedback } : {})
    res.json({ success: true, data: { portfolio } })
  } catch (error) { next(error) }
}

async function setPublished(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_PORTFOLIO_ID', message: 'Portfolio ID is invalid.' } })
    if (typeof req.body.isPublished !== 'boolean' || Object.keys(req.body).some(key => key !== 'isPublished')) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide only isPublished as true or false.' } })
    const before = await Portfolio.findById(req.params.id).select('isPublished').lean()
    const portfolio = await Portfolio.findOneAndUpdate({ _id: req.params.id, status: 'approved' }, { $set: { isPublished: req.body.isPublished, publishedAt: req.body.isPublished ? new Date() : null } }, { new: true, runValidators: true })
    if (!portfolio) {
      const existing = await Portfolio.findById(req.params.id).select('status').lean()
      if (!existing) return res.status(404).json({ success: false, error: { code: 'PORTFOLIO_NOT_FOUND', message: 'Portfolio not found.' } })
      return res.status(409).json({ success: false, error: { code: 'PORTFOLIO_NOT_APPROVED', message: 'Only approved portfolios can be published.' } })
    }
    if (before?.isPublished !== portfolio.isPublished) await recordAudit(req, { action: portfolio.isPublished ? 'portfolio.published' : 'portfolio.unpublished', targetType: 'portfolio', targetId: portfolio._id, metadata: { isPublished: portfolio.isPublished } })
    res.json({ success: true, data: { portfolio } })
  } catch (error) { next(error) }
}

module.exports = { getUserStatus, submitForReview, listPortfolios, getPortfolioDetails, reviewPortfolio, setPublished }
