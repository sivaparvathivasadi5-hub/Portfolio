const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const createApp = require('../app')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Portfolio = require('../models/Portfolio')

const jwtSecret = 'phase-fourteen-security-test-secret-with-enough-length'
const clientOrigin = 'http://localhost:5173'
const csrfToken = 'b'.repeat(64)
const dbName = `portfolio_hub_security_${process.pid}_${Date.now()}`
let server
let baseUrl

function sessionCookie(account, secret = jwtSecret, options = {}) {
  const token = jwt.sign({ sub: account.id, ver: account.authVersion || 0 }, secret, {
    issuer: 'portfolio-hub', audience: 'portfolio-hub-client', ...options,
  })
  return `portfolio_hub_session=${token}; portfolio_hub_csrf=${csrfToken}`
}

async function call(path, { account, method = 'GET', body, origin = clientOrigin, csrf = csrfToken } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(account && { Cookie: sessionCookie(account) }),
      ...(body && { 'Content-Type': 'application/json' }),
      ...(origin && { Origin: origin }),
      ...(method !== 'GET' && { 'X-CSRF-Token': csrf }),
    },
    ...(body && { body: JSON.stringify(body) }),
  })
  return { response, body: await response.json() }
}

test('security middleware enforces origin, CSRF, JWT, roles, sanitization, and safe response fields', async t => {
  await mongoose.connect('mongodb://127.0.0.1:27017', { dbName, serverSelectionTimeoutMS: 5000 })
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve))
    if (mongoose.connection.readyState === 1) { await mongoose.connection.dropDatabase(); await mongoose.disconnect() }
  })
  const passwordHash = await bcrypt.hash('SecureTestPassword9!', 4)
  const [user, admin] = await User.create([
    { name: 'Security User', email: 'security-user@example.test', username: 'security-user', passwordHash, role: 'user' },
    { name: 'Security Admin', email: 'security-admin@example.test', username: 'security-admin', passwordHash, role: 'admin' },
  ])
  await Profile.create({ userId: user.id, fullName: 'Security User' })
  await Portfolio.create({ userId: user.id })
  server = createApp({ clientOrigin, jwtSecret, cookieSecure: true }).listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`

  const health = await fetch(`${baseUrl}/health`)
  assert.equal(health.status, 200)
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(health.headers.get('x-powered-by'), null)

  const foreignOrigin = await call('/public/portfolios?search=x', { origin: 'https://attacker.example' })
  assert.equal(foreignOrigin.response.status, 403)
  const missingCsrf = await call('/me/language', { account: user, method: 'PATCH', body: { preferredLanguage: 'te' }, csrf: 'invalid' })
  assert.equal(missingCsrf.response.status, 403)
  assert.equal(missingCsrf.body.error.code, 'CSRF_INVALID')

  const expiredToken = sessionCookie(user, jwtSecret, { expiresIn: -1 })
  const expired = await fetch(`${baseUrl}/auth/me`, { headers: { Cookie: expiredToken } })
  assert.equal(expired.status, 401)

  const me = await call('/auth/me', { account: user })
  assert.equal(me.response.status, 200)
  assert.equal(Object.hasOwn(me.body.user, 'passwordHash'), false)
  for (const path of ['/admin/dashboard', '/admin/users', '/admin/portfolios', '/admin/audit-logs']) {
    const denied = await call(path, { account: user })
    assert.equal(denied.response.status, 403, `${path} must require Admin`)
  }
  assert.equal((await call('/admin/dashboard', { account: admin })).response.status, 200)

  const login = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { Origin: clientOrigin, Cookie: `portfolio_hub_csrf=${csrfToken}`, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'SecureTestPassword9!' }),
  })
  assert.equal(login.status, 200)
  assert.match(login.headers.get('set-cookie'), /portfolio_hub_session=.*HttpOnly/i)
  assert.match(login.headers.get('set-cookie'), /Secure/i)
  assert.match(login.headers.get('set-cookie'), /SameSite=None/i)
  const limitedPath = await call('/public/portfolios?search=security')
  assert.ok(limitedPath.response.headers.has('ratelimit-policy'))
  let lastLogin
  for (let attempt = 0; attempt < 11; attempt += 1) {
    lastLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { Origin: clientOrigin, Cookie: `portfolio_hub_csrf=${csrfToken}`, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'missing-security-user@example.test', password: 'InvalidPassword9!' }),
    })
  }
  assert.equal(lastLogin.status, 429)

  const sanitized = await call('/me/profile', {
    account: user, method: 'PATCH',
    body: { fullName: "<script>alert('x')</script>Clean Name", $set: { role: 'admin' } },
  })
  assert.equal(sanitized.response.status, 200)
  const storedProfile = await Profile.findOne({ userId: user.id })
  assert.equal(storedProfile.fullName, 'Clean Name')
  assert.equal((await User.findById(user.id)).role, 'user')

  const csrfResponse = await fetch(`${baseUrl}/auth/csrf`, { headers: { Cookie: `portfolio_hub_csrf=${csrfToken}` } })
  assert.equal(csrfResponse.status, 200)
  assert.match(csrfResponse.headers.get('set-cookie'), /portfolio_hub_csrf=.*SameSite=None/i)
  assert.match(csrfResponse.headers.get('set-cookie'), /Secure/i)
})
