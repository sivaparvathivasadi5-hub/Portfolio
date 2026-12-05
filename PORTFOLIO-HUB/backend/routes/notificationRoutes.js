const express = require('express')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const controller = require('../controllers/notificationController')

module.exports = function notificationRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
  const router = express.Router()
  const { authenticateJWT } = createAuthMiddleware({ jwtSecret })
  const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
  router.use(authenticateJWT)
  router.use((req, res, next) => ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
  router.get('/', controller.list)
  router.patch('/read-all', controller.markAllRead)
  router.patch('/:id/read', controller.markRead)
  return router
}
