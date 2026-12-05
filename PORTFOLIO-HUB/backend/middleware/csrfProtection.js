const crypto = require('crypto')

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer)
}

function createCsrfProtection({ clientOrigin, cookieSecure }) {
  const cookieOptions = { path: '/api/v1', secure: cookieSecure, sameSite: cookieSecure ? 'none' : 'strict', maxAge: 8 * 60 * 60 * 1000 }

  function issueToken(req, res) {
    let token = req.cookies?.portfolio_hub_csrf
    if (!token || !/^[a-f0-9]{64}$/.test(token)) token = crypto.randomBytes(32).toString('hex')
    res.cookie('portfolio_hub_csrf', token, { ...cookieOptions, httpOnly: false })
    res.json({ success: true, csrfToken: token })
  }

  function protect(req, res, next) {
    const origin = req.get('origin')
    if (origin !== clientOrigin) return res.status(403).json({ success: false, error: { code: 'INVALID_ORIGIN', message: 'Request origin is not allowed.' } })
    const cookieToken = req.cookies?.portfolio_hub_csrf
    const headerToken = req.get('x-csrf-token')
    if (!safeEqual(cookieToken, headerToken)) return res.status(403).json({ success: false, error: { code: 'CSRF_INVALID', message: 'Security token missing or invalid. Refresh the page and try again.' } })
    next()
  }

  return { issueToken, protect }
}

module.exports = createCsrfProtection
