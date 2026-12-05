const jwt = require('jsonwebtoken')
const User = require('../models/User')

function createAuthMiddleware({ jwtSecret }) {
  if (!jwtSecret) throw new Error('JWT_ACCESS_SECRET is required to configure authentication')

  async function authenticateJWT(req, res, next) {
    try {
      const token = req.cookies?.portfolio_hub_session
      if (!token) return res.status(401).json({ success: false, error: { code: 'AUTH_REQUIRED', message: 'Please sign in to continue.' } })
      const payload = jwt.verify(token, jwtSecret, { issuer: 'portfolio-hub', audience: 'portfolio-hub-client' })
      const user = await User.findById(payload.sub).select('+authVersion')
      if (!user || user.deletedAt || user.authVersion !== payload.ver) return res.status(401).json({ success: false, error: { code: 'SESSION_EXPIRED', message: 'Your session has expired. Please sign in again.' } })
      if (user.status !== 'active') return res.status(403).json({ success: false, error: { code: user.status === 'suspended' ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_INACTIVE', message: user.status === 'suspended' ? 'This account is suspended.' : 'This account is inactive.' } })
      req.authUserDoc = user
      req.authUser = { id: user.id, name: user.name, email: user.email, username: user.username, role: user.role, status: user.status, preferredLanguage: user.preferredLanguage, lastLoginAt: user.lastLoginAt }
      next()
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.name === 'CastError') {
        return res.status(401).json({ success: false, error: { code: 'INVALID_SESSION', message: 'Your session is invalid. Please sign in again.' } })
      }
      next(error)
    }
  }

  function requireAdmin(req, res, next) {
    if (req.authUser?.role !== 'admin') return res.status(403).json({ success: false, error: { code: 'ADMIN_REQUIRED', message: 'Administrator access is required.' } })
    next()
  }

  function requireUser(req, res, next) {
    if (req.authUser?.role !== 'user') return res.status(403).json({ success: false, error: { code: 'USER_REQUIRED', message: 'A user account is required.' } })
    next()
  }

  return { authenticateJWT, requireAdmin, requireUser }
}

module.exports = createAuthMiddleware
