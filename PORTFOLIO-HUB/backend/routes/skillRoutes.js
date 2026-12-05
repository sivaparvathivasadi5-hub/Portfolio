const express = require('express')
const { body, validationResult } = require('express-validator')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const controller = require('../controllers/skillController')
const portfolioEditable = require('../middleware/portfolioEditable')

module.exports = function skillRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
  const router = express.Router()
  const { authenticateJWT, requireUser } = createAuthMiddleware({ jwtSecret })
  const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
  router.use(authenticateJWT, requireUser)
  router.use((req, res, next) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
  router.use(portfolioEditable)
  const validate = rules => [...rules, (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted skill fields.', details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) } })
    next()
  }]
  const fields = (partial = false) => {
    const optional = chain => partial ? chain.optional() : chain
    const allowed = ['name', 'category', 'proficiency', 'displayOrder']
    return [
      optional(body('name')).trim().isLength({ min: 1, max: 80 }).withMessage('Skill name must be 1–80 characters.'),
      optional(body('category')).trim().isLength({ min: 1, max: 80 }).withMessage('Category must be 1–80 characters.'),
      optional(body('proficiency')).isInt({ min: 0, max: 100 }).withMessage('Proficiency must be between 0 and 100.').toInt(),
      optional(body('displayOrder')).isInt({ min: 0, max: 10000 }).withMessage('Display order must be between 0 and 10000.').toInt(),
      body().custom((value, { req }) => Object.keys(req.body || {}).every(key => allowed.includes(key))).withMessage('One or more skill fields are not editable.'),
    ]
  }
  router.get('/', controller.list)
  router.post('/', validate(fields()), controller.create)
  router.get('/:id', controller.validateId, controller.getOne)
  router.patch('/:id', controller.validateId, validate(fields(true)), controller.update)
  router.delete('/:id', controller.validateId, controller.remove)
  return router
}
