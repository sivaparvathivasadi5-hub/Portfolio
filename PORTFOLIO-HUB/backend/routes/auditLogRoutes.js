const express = require('express')
const createAuthMiddleware = require('../middleware/auth')
const controller = require('../controllers/auditLogController')

module.exports = function auditLogRoutes({ jwtSecret }) {
  const router = express.Router()
  const { authenticateJWT, requireAdmin } = createAuthMiddleware({ jwtSecret })
  router.use(authenticateJWT, requireAdmin)
  router.get('/', controller.list)
  return router
}
