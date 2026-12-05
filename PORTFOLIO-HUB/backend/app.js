const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const cookieParser = require('cookie-parser')
const mongoSanitize = require('express-mongo-sanitize')
const xss = require('xss')
const healthRoutes = require('./routes/healthRoutes')
const authRoutes = require('./routes/authRoutes')
const adminRoutes = require('./routes/adminRoutes')
const meRoutes = require('./routes/meRoutes')
const projectRoutes = require('./routes/projectRoutes')
const skillRoutes = require('./routes/skillRoutes')
const certificateRoutes = require('./routes/certificateRoutes')
const educationRoutes = require('./routes/educationRoutes')
const experienceRoutes = require('./routes/experienceRoutes')
const uploadController = require('./controllers/uploadController')
const createUploadRoutes = require('./routes/uploadRoutes')
const adminPortfolioRoutes = require('./routes/adminPortfolioRoutes')
const publicPortfolioRoutes = require('./routes/publicPortfolioRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const auditLogRoutes = require('./routes/auditLogRoutes')
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler')

function createApp({ clientOrigin, jwtSecret, publicBaseUrl = process.env.PUBLIC_BASE_URL, cookieSecure = process.env.NODE_ENV === 'production' }) {
  const app = express()
  app.locals.publicBaseUrl = publicBaseUrl ? String(publicBaseUrl).replace(/\/$/, '') : ''
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: clientOrigin, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'], credentials: true }))
  app.use((req, res, next) => {
    const origin = req.get('origin')
    if (origin && origin !== clientOrigin) return res.status(403).json({ success: false, error: { code: 'INVALID_ORIGIN', message: 'Request origin is not allowed.' } })
    next()
  })
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: false, limit: '1mb' }))
  app.use(cookieParser())
  // Strip MongoDB operators from untrusted request data before it reaches queries.
  app.use(mongoSanitize())
  // Portfolio text is plain text. Strip submitted markup before storing or reflecting it.
  app.use((req, res, next) => {
    const clean = (value, field = '') => {
      if (/password/i.test(field)) return value
      if (Array.isArray(value)) return value.map(item => clean(item, field))
      if (value && typeof value === 'object') {
        for (const key of Object.keys(value)) value[key] = clean(value[key], key)
        return value
      }
      return typeof value === 'string' ? xss(value, { whiteList: {}, stripIgnoreTag: true, stripIgnoreTagBody: ['script', 'style'] }) : value
    }
    if (req.body && typeof req.body === 'object') {
      for (const key of Object.keys(req.body)) req.body[key] = clean(req.body[key], key)
    }
    next()
  })
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }))
  app.use('/api/v1/public/portfolios', rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false }))
  app.get('/', (req, res) => res.json({ success: true, service: 'portfolio-hub-api', docs: '/api/v1/health' }))
  app.use('/api/v1/health', healthRoutes)
  app.get('/api/v1/public/:username/resume', uploadController.publicResume)
  app.use('/api/v1/public/portfolios', publicPortfolioRoutes)
  app.use('/api/v1/auth', authRoutes({ clientOrigin, jwtSecret, cookieSecure }))
  app.use('/api/v1/notifications', notificationRoutes({ clientOrigin, jwtSecret, cookieSecure }))
  app.use('/api/v1/admin/audit-logs', auditLogRoutes({ jwtSecret }))
  app.use('/api/v1/admin/portfolios', adminPortfolioRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/admin', adminRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/me/projects', projectRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/me/skills', skillRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/me/certificates', certificateRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/me/education', educationRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/me/experiences', experienceRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/me/uploads', createUploadRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use('/api/v1/me', meRoutes({ jwtSecret, clientOrigin, cookieSecure }))
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}

module.exports = createApp
