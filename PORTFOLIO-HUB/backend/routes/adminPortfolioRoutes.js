const express = require('express')
const { body, validationResult } = require('express-validator')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const controller = require('../controllers/portfolioController')

module.exports = function adminPortfolioRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
  const router = express.Router()
  const { authenticateJWT, requireAdmin } = createAuthMiddleware({ jwtSecret })
  const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
  router.use(authenticateJWT, requireAdmin)
  router.use((req, res, next) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
  const validate = rules => [...rules, (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields.', details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) } })
    next()
  }]
  router.get('/', controller.listPortfolios)
  router.get('/:id', controller.getPortfolioDetails)
  router.patch('/:id/review', validate([
    body('status').isIn(['approved', 'rejected']).withMessage('Review status must be approved or rejected.'),
    body('feedback').optional({ values: 'falsy' }).isString().trim().isLength({ max: 3000 }).withMessage('Feedback must be 3000 characters or fewer.'),
    body().custom((value, { req }) => Object.keys(req.body || {}).every(key => ['status', 'feedback'].includes(key))).withMessage('Only status and feedback can be changed.'),
  ]), controller.reviewPortfolio)
  router.patch('/:id/publish', validate([
    body('isPublished').isBoolean().withMessage('isPublished must be true or false.'),
    body().custom((value, { req }) => Object.keys(req.body || {}).length === 1 && Object.prototype.hasOwnProperty.call(req.body, 'isPublished')).withMessage('Provide only isPublished.'),
  ]), controller.setPublished)
  return router
}
