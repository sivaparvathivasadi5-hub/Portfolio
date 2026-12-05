const express = require('express')
const { body, validationResult } = require('express-validator')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const controller = require('../controllers/adminController')

module.exports = function adminRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
  const router = express.Router()
  const { authenticateJWT, requireAdmin } = createAuthMiddleware({ jwtSecret })
  const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
  router.use(authenticateJWT, requireAdmin)
  router.use((req, res, next) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
  const validate = (rules) => [...rules, (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields.', details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) } })
    next()
  }]
  const userFields = () => [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
    body('email').isEmail().withMessage('Enter a valid email address.').bail().trim().customSanitizer(value => value.toLowerCase()).isLength({ max: 254 }),
    body('username').trim().toLowerCase().matches(/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/).withMessage('Username must be 3–30 characters using lowercase letters, numbers, and hyphens.'),
  ]
  router.get('/dashboard', controller.getDashboard)
  router.get('/users', controller.listUsers)
  router.post('/users', validate([...userFields(), body('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('Invalid user status.')]), controller.createUser)
  router.get('/users/:id', controller.validateObjectId, controller.getUser)
  router.patch('/users/:id/status', controller.validateObjectId, validate([body('status').isIn(['active', 'inactive', 'suspended']).withMessage('Invalid user status.')]), controller.updateUserStatus)
  router.patch('/users/:id', controller.validateObjectId, validate([...userFields().map(rule => rule.optional()), body().custom((value, { req }) => Object.keys(req.body || {}).every(key => ['name', 'email', 'username'].includes(key))).withMessage('Only name, email, and username can be edited.')]), controller.updateUser)
  router.delete('/users/:id', controller.validateObjectId, controller.deleteUser)
  router.post('/users/:id/reset-password', controller.validateObjectId, controller.resetPassword)
  return router
}
