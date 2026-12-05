const Portfolio = require('../models/Portfolio')

module.exports = async function portfolioEditable(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next()
  try {
    const portfolio = await Portfolio.findOne({ userId: req.authUser.id }).select('status').lean()
    if (portfolio?.status === 'submitted') return res.status(409).json({ success: false, error: { code: 'PORTFOLIO_LOCKED', message: 'Your portfolio is submitted for review. Editing is locked until the Admin approves or rejects it.' } })
    next()
  } catch (error) { next(error) }
}
