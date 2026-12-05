const express = require('express')
const { body, query, validationResult } = require('express-validator')
const mongoose = require('mongoose')
const createAuthMiddleware = require('../middleware/auth')
const createCsrfProtection = require('../middleware/csrfProtection')
const controller = require('../controllers/meController')
const portfolioController = require('../controllers/portfolioController')
const portfolioEditable = require('../middleware/portfolioEditable')

module.exports = function meRoutes({ jwtSecret, clientOrigin, cookieSecure }) {
  const router = express.Router()
  const { authenticateJWT, requireUser } = createAuthMiddleware({ jwtSecret })
  const csrf = createCsrfProtection({ clientOrigin, cookieSecure })
  router.use(authenticateJWT)
  router.patch('/language', csrf.protect, controller.updateLanguage)
  router.patch('/settings/password', csrf.protect, [
    body('currentPassword').isString().isLength({ min: 1, max: 72 }).withMessage('Enter your current password.'),
    body('newPassword').isString().isLength({ min: 12, max: 72 }).withMessage('New password must be 12 to 72 characters.'),
    body('newPassword').matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S+$/).withMessage('Use uppercase and lowercase letters, a number, and a symbol without spaces.'),
    body('newPassword').custom((value, { req }) => value !== req.body.currentPassword).withMessage('Choose a password different from your current password.'),
    body().custom((value, { req }) => Object.keys(req.body || {}).length === 2 && ['currentPassword', 'newPassword'].every(key => Object.hasOwn(req.body, key))).withMessage('Provide only currentPassword and newPassword.'),
    (req, res, next) => { const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the password fields.', details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) } }); next() },
  ], controller.changePassword)
  router.use(requireUser)
  router.use((req, res, next) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? csrf.protect(req, res, next) : next())
  router.patch('/settings/public-visibility', controller.updatePublicVisibility)
  router.post('/portfolio/submit', portfolioController.submitForReview)
  router.use(portfolioEditable)

  const validate = rules => [...rules, (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields.', details: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) } })
    next()
  }]
  const profileRules = () => [
    body('fullName').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Full name must be 2–120 characters.'),
    body('headline').optional().trim().isLength({ max: 160 }).withMessage('Headline must be at most 160 characters.'),
    body('phone').optional().trim().isLength({ max: 30 }).withMessage('Phone must be at most 30 characters.'),
    body('location').optional().trim().isLength({ max: 120 }).withMessage('Location must be at most 120 characters.'),
    body('bio').optional().trim().isLength({ max: 3000 }).withMessage('Biography must be at most 3000 characters.'),
    body('profileImageUrl').optional({ checkFalsy: true }).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Profile image must be a valid http or https URL.'),
    body('email').optional().isEmail().withMessage('Enter a valid email address.').bail().trim().customSanitizer(value => value.toLowerCase()).isLength({ max: 254 }),
    body('username').optional().trim().toLowerCase().matches(/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/).withMessage('Username must be 3–30 lowercase letters, numbers, or hyphens.'),
    ...['isPhonePublic', 'isEmailPublic', 'isVisible'].map(field => body(field).optional().isBoolean().withMessage(`${field} must be true or false.`).toBoolean()),
    body().custom((value, { req }) => Object.keys(req.body || {}).every(key => [...['fullName', 'headline', 'phone', 'location', 'bio', 'profileImageUrl', 'email', 'username', 'isPhonePublic', 'isEmailPublic', 'isVisible']].includes(key))).withMessage('One or more profile fields are not editable here.'),
  ]
  const validSocialUrl = body('url').isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Enter a valid http or https URL.')
  const socialFieldsAllowed = body().custom((value, { req }) => Object.keys(req.body || {}).every(key => ['type', 'label', 'url'].includes(key))).withMessage('Only type, label, and URL can be changed.')

  router.get('/dashboard', controller.getDashboard)
  router.get('/portfolio/share', controller.getPortfolioShare)
  router.get('/portfolio/status', portfolioController.getUserStatus)
  router.get('/profile', controller.getProfile)
  router.patch('/profile', validate(profileRules()), controller.updateProfile)
  router.get('/username-availability', validate([query('username').isString().withMessage('Enter a username.')]), controller.checkUsername)
  router.get('/social-links', controller.listSocialLinks)
  router.post('/social-links', validate([
    body('type').isIn(['github', 'linkedin', 'website', 'other']).withMessage('Choose a supported social link type.'),
    body('label').optional().trim().isLength({ max: 80 }).withMessage('Label must be at most 80 characters.'),
    validSocialUrl,
    body('label').custom((value, { req }) => req.body.type !== 'other' || Boolean(value?.trim())).withMessage('Add a label for other links.'),
  ]), controller.addSocialLink)
  router.patch('/social-links/:id', validate([
    paramObjectId(),
    body('type').optional().isIn(['github', 'linkedin', 'website', 'other']).withMessage('Choose a supported social link type.'),
    body('label').optional().trim().isLength({ max: 80 }).withMessage('Label must be at most 80 characters.'),
    body('url').optional().isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Enter a valid http or https URL.'),
    socialFieldsAllowed,
  ]), controller.updateSocialLink)
  router.delete('/social-links/:id', validate([paramObjectId()]), controller.deleteSocialLink)
  return router

  function paramObjectId() {
    return require('express-validator').param('id').custom(value => mongoose.isValidObjectId(value)).withMessage('Social link ID is invalid.')
  }
}
