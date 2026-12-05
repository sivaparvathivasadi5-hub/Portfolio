const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const createApp = require('../app')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Portfolio = require('../models/Portfolio')
const Skill = require('../models/Skill')
const Notification = require('../models/Notification')
const AuditLog = require('../models/AuditLog')

const jwtSecret = 'phase-thirteen-integration-secret-with-32-chars'
const clientOrigin = 'http://localhost:5173'
const csrfToken = 'c'.repeat(64)
const dbName = `portfolio_hub_phase13_${process.pid}_${Date.now()}`
let server
let baseUrl
let user
let admin
let portfolio

function cookieFor(account, version = 0) {
  const token = jwt.sign({ sub: account.id, ver: version }, jwtSecret, { issuer: 'portfolio-hub', audience: 'portfolio-hub-client' })
  return `portfolio_hub_session=${token}; portfolio_hub_csrf=${csrfToken}`
}
async function request(account, path, { method = 'GET', body, version = 0 } = {}) {
  const response = await fetch(`${baseUrl}${path}`, { method, headers: { Cookie: cookieFor(account, version), ...(body && { 'Content-Type': 'application/json' }), ...(method !== 'GET' && { Origin: clientOrigin, 'X-CSRF-Token': csrfToken }) }, ...(body && { body: JSON.stringify(body) }) })
  return { status: response.status, body: await response.json() }
}
async function login(email, password) {
  const response = await fetch(`${baseUrl}/auth/login`, { method: 'POST', headers: { Cookie: `portfolio_hub_csrf=${csrfToken}`, Origin: clientOrigin, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
  const body = await response.json()
  const cookie = response.headers.get('set-cookie') || ''
  return { status: response.status, body, token: cookie.match(/portfolio_hub_session=([^;]+)/)?.[1] }
}
async function requestToken(token, account, path, { method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, { method, headers: { Cookie: `portfolio_hub_session=${token}; portfolio_hub_csrf=${csrfToken}`, ...(body && { 'Content-Type': 'application/json' }), ...(method !== 'GET' && { Origin: clientOrigin, 'X-CSRF-Token': csrfToken }) }, ...(body && { body: JSON.stringify(body) }) })
  return { status: response.status, body: await response.json() }
}

test('settings, notifications, and audit logs enforce password revocation, ownership, and event history', async t => {
  await mongoose.connect('mongodb://127.0.0.1:27017', { dbName, serverSelectionTimeoutMS: 5000 })
  t.after(async () => { if (server) await new Promise(resolve => server.close(resolve)); if (mongoose.connection.readyState === 1) { await mongoose.connection.dropDatabase(); await mongoose.disconnect() } })
  ;[user, admin] = await User.create([
    { name: 'Phase Thirteen User', email: 'phase13-user@example.test', username: 'phase13-user', passwordHash: await bcrypt.hash('Old-Password1!', 12), role: 'user' },
    { name: 'Phase Thirteen Admin', email: 'phase13-admin@example.test', username: 'phase13-admin', passwordHash: await bcrypt.hash('Admin-Password1!', 12), role: 'admin' },
  ])
  await Profile.create({ userId: user.id, fullName: user.name, headline: 'Product engineer' })
  portfolio = await Portfolio.create({ userId: user.id })
  await Skill.create({ userId: user.id, name: 'React', category: 'Frontend', proficiency: 90 })
  const app = createApp({ clientOrigin, jwtSecret, publicBaseUrl: 'https://portfolio.example.test', cookieSecure: false })
  server = app.listen(0); await new Promise(resolve => server.once('listening', resolve)); baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`
  const adminToken = jwt.sign({ sub: admin.id, ver: 0 }, jwtSecret, { issuer: 'portfolio-hub', audience: 'portfolio-hub-client' })
  let userToken = jwt.sign({ sub: user.id, ver: 0 }, jwtSecret, { issuer: 'portfolio-hub', audience: 'portfolio-hub-client' })

  let response = await request(user, '/me/settings/password', { method: 'PATCH', body: { currentPassword: 'wrong-password', newPassword: 'Strong-NewPassword2!' } })
  assert.equal(response.status, 400)
  response = await request(user, '/me/settings/password', { method: 'PATCH', body: { currentPassword: 'Old-Password1!', newPassword: 'weak' } })
  assert.equal(response.status, 400)
  response = await request(user, '/me/settings/password', { method: 'PATCH', body: { currentPassword: 'Old-Password1!', newPassword: 'Old-Password1!' } })
  assert.equal(response.status, 400)
  response = await request(user, '/me/settings/password', { method: 'PATCH', body: { currentPassword: 'Old-Password1!', newPassword: 'Strong-NewPassword2!' } })
  assert.equal(response.status, 200)
  assert.equal(response.body.data.reauthenticationRequired, true)
  response = await requestToken(userToken, user, '/me/dashboard')
  assert.equal(response.status, 401)
  const oldLogin = await login(user.email, 'Old-Password1!')
  assert.equal(oldLogin.status, 401)
  const newLogin = await login(user.email, 'Strong-NewPassword2!')
  assert.equal(newLogin.status, 200)
  assert.ok(newLogin.token)
  userToken = newLogin.token

  response = await requestToken(userToken, user, '/me/settings/public-visibility', { method: 'PATCH', body: { isVisible: false } })
  assert.equal(response.status, 200)
  assert.equal((await Profile.findOne({ userId: user.id })).isVisible, false)
  response = await requestToken(adminToken, admin, '/me/settings/public-visibility', { method: 'PATCH', body: { isVisible: false } })
  assert.equal(response.status, 403)
  response = await requestToken(userToken, user, '/me/settings/public-visibility', { method: 'PATCH', body: { isVisible: true } })
  assert.equal(response.status, 200)
  response = await requestToken(userToken, user, '/me/portfolio/submit', { method: 'POST', body: {} })
  assert.equal(response.status, 200)
  response = await request(admin, '/notifications', { version: 0 })
  assert.equal(response.status, 200)
  assert.ok(response.body.data.notifications.some(item => item.type === 'portfolio.submitted'))
  response = await requestToken(adminToken, admin, `/admin/portfolios/${portfolio.id}/review`, { method: 'PATCH', body: { status: 'approved' } })
  assert.equal(response.status, 200)
  response = await requestToken(adminToken, admin, `/admin/portfolios/${portfolio.id}/publish`, { method: 'PATCH', body: { isPublished: true } })
  assert.equal(response.status, 200)
  response = await requestToken(userToken, user, '/notifications?limit=1')
  assert.equal(response.status, 200)
  assert.ok(response.body.data.unreadCount >= 1)
  assert.equal(response.body.data.notifications[0].title, 'portfolioApproved')
  const notificationId = response.body.data.notifications[0]._id
  const other = await User.create({ name: 'Other Account', email: 'phase13-other@example.test', username: 'phase13-other', passwordHash: await bcrypt.hash('Other-Password1!', 12), role: 'user' })
  const privateNotification = await Notification.create({ userId: other.id, type: 'account.activated', title: 'userActivated', message: 'userActivated' })
  response = await requestToken(userToken, user, `/notifications/${privateNotification.id}/read`, { method: 'PATCH', body: {} })
  assert.equal(response.status, 404)
  response = await requestToken(userToken, user, `/notifications/${notificationId}/read`, { method: 'PATCH', body: {} })
  assert.equal(response.status, 200)
  response = await requestToken(userToken, user, '/notifications/read-all', { method: 'PATCH', body: {} })
  assert.equal(response.status, 200)
  response = await requestToken(userToken, user, '/notifications')
  assert.equal(response.body.data.unreadCount, 0)
  response = await requestToken(userToken, user, '/admin/audit-logs')
  assert.equal(response.status, 403)

  const created = await requestToken(adminToken, admin, '/admin/users', { method: 'POST', body: { name: 'Managed User', email: 'managed@example.test', username: 'managed-user' } })
  assert.equal(created.status, 201)
  const managedId = created.body.data.user.id
  assert.ok(created.body.data.temporaryPassword)
  response = await requestToken(adminToken, admin, `/admin/users/${managedId}`, { method: 'PATCH', body: { name: 'Managed User Updated' } })
  assert.equal(response.status, 200)
  response = await requestToken(adminToken, admin, `/admin/users/${managedId}/status`, { method: 'PATCH', body: { status: 'inactive' } })
  assert.equal(response.status, 200)
  assert.equal(await Notification.countDocuments({ userId: managedId, type: 'account.deactivated' }), 1)
  response = await requestToken(adminToken, admin, `/admin/users/${managedId}/status`, { method: 'PATCH', body: { status: 'active' } })
  assert.equal(response.status, 200)
  assert.equal(await Notification.countDocuments({ userId: managedId, type: 'account.activated' }), 1)
  response = await requestToken(adminToken, admin, `/admin/users/${managedId}/reset-password`, { method: 'POST', body: {} })
  assert.equal(response.status, 200)
  assert.ok(response.body.data.temporaryPassword)
  response = await requestToken(adminToken, admin, `/admin/users/${managedId}`, { method: 'DELETE' })
  assert.equal(response.status, 200)

  const audit = await requestToken(adminToken, admin, '/admin/audit-logs?page=1&limit=100')
  assert.equal(audit.status, 200)
  const actionNames = audit.body.data.logs.map(item => item.action)
  for (const action of ['auth.login_failed','user.password_changed','portfolio.reviewed','portfolio.published','user.created','user.updated','user.status_changed','user.password_reset','user.soft_deleted']) assert.ok(actionNames.includes(action), `Missing audit action ${action}`)
  assert.equal(JSON.stringify(audit.body).includes('Strong-NewPassword2!'), false)
  assert.equal(JSON.stringify(audit.body).includes(oldLogin.token || 'placeholder-never-found'), false)
  const actorFilter = await requestToken(adminToken, admin, '/admin/audit-logs?actor=Phase%20Thirteen%20Admin')
  assert.ok(actorFilter.body.data.logs.length > 0)
  const actionFilter = await requestToken(adminToken, admin, '/admin/audit-logs?action=portfolio.published')
  assert.equal(actionFilter.body.data.logs.length, 1)
  const dateFilter = await requestToken(adminToken, admin, '/admin/audit-logs?from=not-a-date')
  assert.equal(dateFilter.status, 400)
  assert.equal((await AuditLog.countDocuments({ action: 'auth.login_failed' })) >= 1, true)
  assert.equal((await Notification.countDocuments({ userId: admin.id, type: 'portfolio.submitted' })) >= 1, true)
  await assert.rejects(() => AuditLog.create({ action: 'test.secret_rejected', metadata: { nested: { password: 'must-not-be-stored' } } }))
  response = await request(admin, '/me/settings/password', { method: 'PATCH', body: { currentPassword: 'Admin-Password1!', newPassword: 'Admin-ChangedPassword2!' } })
  assert.equal(response.status, 200)
  response = await requestToken(adminToken, admin, '/admin/dashboard')
  assert.equal(response.status, 401)
  assert.equal(await AuditLog.countDocuments({ action: 'user.password_changed' }), 2)
})

