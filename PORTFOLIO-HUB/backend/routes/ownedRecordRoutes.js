const express = require('express')
const { body, validationResult } = require('express-validator')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const createOwnedRecordController = require('../controllers/ownedRecordController')
const portfolioEditable = require('../middleware/portfolioEditable')

function allowedFields(fields) {
  return body().custom((value, { req }) => Object.keys(req.body || {}).every(key => fields.includes(key))).withMessage('One or more fields are not editable.')
}

function makeRecordRoutes({ Model, resource, singular, sort, fields, validateCreate = [], validateUpdate = [], mapInput, extraRoutes }) {
  return function recordRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
    const router = express.Router()
    const { authenticateJWT, requireUser } = createAuthMiddleware({ jwtSecret })
    const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
    const controller = createOwnedRecordController({ Model, resource, singular, sort, mapInput })
    router.use(authenticateJWT, requireUser)
    router.use((req, res, next) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
    router.use(portfolioEditable)
    const validate = rules => [...rules, allowedFields(fields), (req, res, next) => {
      const errors = validationResult(req)
      if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: `Please check the submitted ${singular} fields.`, details: errors.array().map(({ path, msg }) => ({ field: path || 'body', message: msg })) } })
      next()
    }]
    router.get('/', controller.list)
    router.post('/', validate(validateCreate), controller.create)
    router.get('/:id', controller.validateId, controller.getOne)
    router.patch('/:id', controller.validateId, validate(validateUpdate), controller.update)
    router.delete('/:id', controller.validateId, controller.remove)
    if (extraRoutes) extraRoutes(router, controller)
    return router
  }
}

module.exports = makeRecordRoutes
