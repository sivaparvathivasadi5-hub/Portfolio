const express = require('express')
const { body, validationResult } = require('express-validator')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const controller = require('../controllers/projectController')
const uploadController = require('../controllers/uploadController')
const { imageUpload } = require('../middleware/upload')
const portfolioEditable = require('../middleware/portfolioEditable')

module.exports = function projectRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
  const router = express.Router()
  const { authenticateJWT, requireUser } = createAuthMiddleware({ jwtSecret })
  const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
  router.use(authenticateJWT, requireUser)
  router.use((req, res, next) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
  router.use(portfolioEditable)
  const validate = rules => [...rules, (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted project fields.', details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) } })
    next()
  }]
  const projectRules = (partial = false) => {
    const optional = chain => chain.optional({ checkFalsy: true })
    const allowed = ['title', 'description', 'technologies', 'githubUrl', 'liveUrl', 'startDate', 'endDate', 'isFeatured', 'imageUrl']
    return [
      (partial ? body('title').optional({ checkFalsy: true }) : body('title')).trim().isLength({ min: 2, max: 160 }).withMessage('Title must be between 2 and 160 characters.'),
      optional(body('description')).trim().isLength({ max: 5000 }).withMessage('Description must be at most 5000 characters.'),
      optional(body('technologies')).isArray({ max: 30 }).withMessage('Technologies must be an array of at most 30 values.'),
      body('technologies.*').optional().isString().trim().isLength({ min: 1, max: 60 }).withMessage('Each technology must be 1–60 characters.'),
      optional(body('githubUrl')).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('GitHub URL must be a valid http or https URL.'),
      optional(body('liveUrl')).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Live URL must be a valid http or https URL.'),
      optional(body('startDate')).isISO8601({ strict: true }).withMessage('Start date must be a valid date.').bail().toDate(),
      optional(body('endDate')).isISO8601({ strict: true }).withMessage('End date must be a valid date.').bail().toDate(),
      optional(body('isFeatured')).isBoolean().withMessage('Featured must be true or false.').toBoolean(),
      optional(body('imageUrl')).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Image URL must be a valid http or https URL.'),
      body().custom((value, { req }) => Object.keys(req.body || {}).every(key => allowed.includes(key))).withMessage('One or more project fields are not editable.'),
      body().custom((value, { req }) => {
        if (!req.body.startDate || !req.body.endDate) return true
        return new Date(req.body.endDate) >= new Date(req.body.startDate)
      }).withMessage('End date cannot be before start date.'),
    ]
  }
  router.get('/', controller.list)
  router.post('/', validate(projectRules()), controller.create)
  router.post('/:id/image', controller.validateId, imageUpload, uploadController.uploadProjectImage)
  router.get('/:id', controller.validateId, controller.getOne)
  router.patch('/:id', controller.validateId, validate(projectRules(true)), controller.update)
  router.delete('/:id', controller.validateId, controller.remove)
  return router
}
