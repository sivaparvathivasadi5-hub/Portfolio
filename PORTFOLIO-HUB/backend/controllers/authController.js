const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { recordAudit } = require('../services/auditService')

const SESSION_COOKIE = 'portfolio_hub_session'
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, username: user.username, role: user.role, status: user.status, preferredLanguage: user.preferredLanguage, lastLoginAt: user.lastLoginAt }
}

function sessionCookieOptions(cookieSecure) {
  return { httpOnly: true, secure: cookieSecure, sameSite: cookieSecure ? 'none' : 'strict', path: '/api/v1', maxAge: SESSION_MAX_AGE }
}

function sessionClearOptions(cookieSecure) {
  return { httpOnly: true, secure: cookieSecure, sameSite: cookieSecure ? 'none' : 'strict', path: '/api/v1' }
}

function createAuthController({ jwtSecret, cookieSecure }) {
  async function login(req, res, next) {
    try {
      const email = req.body.email.trim().toLowerCase()
      const password = req.body.password
      const user = await User.findOne({ email }).select('+passwordHash +authVersion')
      // Keep the response identical for an unknown email and an incorrect password.
      const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, '$2a$12$C6UzMDM.H6dfI/f/IKcEe.6J7V7rq1FS3qLG2g2x1J8Z48w.2e7vW')
      if (!user || !passwordMatches) {
        await recordAudit(req, { action: 'auth.login_failed', targetType: user ? 'user' : 'login_attempt', targetId: user?._id || null, metadata: { reason: 'invalid_credentials' } })
        return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } })
      }
      if (user.status !== 'active') {
        const suspended = user.status === 'suspended'
        await recordAudit(req, { action: 'auth.login_failed', targetType: 'user', targetId: user._id, metadata: { reason: suspended ? 'account_suspended' : 'account_inactive' } })
        return res.status(403).json({ success: false, error: { code: suspended ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_INACTIVE', message: suspended ? 'This account is suspended. Contact an administrator.' : 'This account is inactive. Contact an administrator.' } })
      }

      user.lastLoginAt = new Date()
      await user.save()
      const token = jwt.sign({ ver: user.authVersion }, jwtSecret, { subject: user.id, expiresIn: '8h', issuer: 'portfolio-hub', audience: 'portfolio-hub-client' })
      res.cookie(SESSION_COOKIE, token, sessionCookieOptions(cookieSecure))
      res.json({ success: true, user: publicUser(user) })
    } catch (error) { next(error) }
  }

  async function logout(req, res, next) {
    try {
      await User.updateOne({ _id: req.authUser.id }, { $inc: { authVersion: 1 } })
      res.clearCookie(SESSION_COOKIE, sessionClearOptions(cookieSecure))
      res.json({ success: true, message: 'You have been signed out.' })
    } catch (error) { next(error) }
  }

  function me(req, res) { res.json({ success: true, user: req.authUser }) }

  return { login, logout, me }
}

module.exports = createAuthController
