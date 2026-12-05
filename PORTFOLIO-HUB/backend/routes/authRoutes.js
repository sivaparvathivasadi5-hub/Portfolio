const express = require('express')
const rateLimit = require('express-rate-limit')
const { body, validationResult } = require('express-validator')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const createAuthController = require('../controllers/authController')

module.exports = function authRoutes(options) {
  const router = express.Router()
  const { authenticateJWT } = createAuthMiddleware(options)
  const csrf = createCsrfProtection(options)
  const controller = createAuthController(options)
  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { success: false, error: { code: 'LOGIN_RATE_LIMITED', message: 'Too many sign-in attempts. Please try again in 15 minutes.' } } })
  const validateLogin = [
    body('email').isEmail().withMessage('Enter a valid email address.').bail().trim().customSanitizer(value => value.toLowerCase()),
    body('password').isString().withMessage('Password is required.').bail().isLength({ min: 1, max: 72 }).withMessage('Password must be no longer than 72 characters.'),
    (req, res, next) => {
      const errors = validationResult(req)
      if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check your sign-in details.', details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) } })
      next()
    },
  ]

  router.get('/csrf', csrf.issueToken)
  router.post('/login', csrf.protect, loginLimiter, validateLogin, controller.login)
  router.post('/logout', csrf.protect, authenticateJWT, controller.logout)
  router.get('/me', authenticateJWT, controller.me)
  return router
}
