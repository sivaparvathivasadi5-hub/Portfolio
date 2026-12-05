const express = require('express')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const { imageUpload, pdfUpload } = require('../middleware/upload')
const controller = require('../controllers/uploadController')
const portfolioEditable = require('../middleware/portfolioEditable')

module.exports = function uploadRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
  const router = express.Router()
  const { authenticateJWT, requireUser } = createAuthMiddleware({ jwtSecret })
  const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
  router.use(authenticateJWT, requireUser)
  router.use((req, res, next) => ['POST', 'PATCH', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
  router.use(portfolioEditable)
  router.post('/profile-image', imageUpload, controller.uploadProfileImage)
  router.get('/resume', controller.getResume)
  router.post('/resume', pdfUpload, controller.uploadResume)
  router.patch('/resume/visibility', controller.setResumeVisibility)
  router.delete('/resume', controller.deleteResume)
  return router
}
