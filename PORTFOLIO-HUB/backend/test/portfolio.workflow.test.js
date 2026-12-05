const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const createApp = require('../app')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Skill = require('../models/Skill')
const Portfolio = require('../models/Portfolio')

const jwtSecret = 'phase-nine-integration-secret-with-adequate-length'
const clientOrigin = 'http://localhost:5173'
const csrfToken = 'a'.repeat(64)
const dbName = `portfolio_hub_phase9_${process.pid}_${Date.now()}`
let server
let baseUrl
let user
let secondUser
let admin

function sessionCookie(account) {
  const token = jwt.sign({ sub: account.id, ver: 0 }, jwtSecret, { issuer: 'portfolio-hub', audience: 'portfolio-hub-client' })
  return `portfolio_hub_session=${token}; portfolio_hub_csrf=${csrfToken}`
}

async function request(account, path, { method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { Cookie: sessionCookie(account), ...(body && { 'Content-Type': 'application/json' }), ...(method !== 'GET' && { Origin: clientOrigin, 'X-CSRF-Token': csrfToken }) },
    ...(body && { body: JSON.stringify(body) }),
  })
  return { status: response.status, body: await response.json() }
}

test('portfolio review workflow enforces transitions, ownership, feedback, and live dashboard counts', async t => {
  await mongoose.connect('mongodb://127.0.0.1:27017', { dbName, serverSelectionTimeoutMS: 5000 })
  t.after(async () => { if (server) await new Promise(resolve => server.close(resolve)); if (mongoose.connection.readyState === 1) { await mongoose.connection.dropDatabase(); await mongoose.disconnect() } })
  ;[user, secondUser, admin] = await User.create([
    { name: 'Portfolio User', email: 'workflow-user@example.test', username: 'workflow-user', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Second User', email: 'workflow-second@example.test', username: 'workflow-second', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Workflow Admin', email: 'workflow-admin@example.test', username: 'workflow-admin', passwordHash: 'x'.repeat(60), role: 'admin' },
  ])
  const profile = await Profile.create({ userId: user.id, fullName: 'Portfolio User' })
  await Profile.create({ userId: secondUser.id, fullName: 'Second User', headline: 'Designer' })
  const firstPortfolio = await Portfolio.create({ userId: user.id })
  const secondPortfolio = await Portfolio.create({ userId: secondUser.id })
  const app = createApp({ clientOrigin, jwtSecret, publicBaseUrl: 'https://portfolio.example.test', cookieSecure: false })
  server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`
  let response = await request(user, '/me/portfolio/share')
  assert.equal(response.status, 200)
  assert.equal(response.body.data.isAvailable, false)
  assert.equal(response.body.data.publicUrl, null)
  response = await request(admin, '/me/portfolio/share')
  assert.equal(response.status, 403)

  response = await request(user, '/me/portfolio/status')
  assert.equal(response.status, 200)
  assert.equal(response.body.data.requirements.ready, false)
  response = await request(user, '/me/language', { method: 'PATCH', body: { preferredLanguage: 'te' } })
  assert.equal(response.status, 200)
  assert.equal((await User.findById(user.id)).preferredLanguage, 'te')
  response = await request(admin, '/me/language', { method: 'PATCH', body: { preferredLanguage: 'hi' } })
  assert.equal(response.status, 200)
  assert.equal((await User.findById(admin.id)).preferredLanguage, 'hi')
  response = await request(user, '/me/language', { method: 'PATCH', body: { preferredLanguage: 'fr' } })
  assert.equal(response.status, 400)
  response = await request(user, '/me/portfolio/submit', { method: 'POST', body: {} })
  assert.equal(response.status, 422)
  assert.equal(response.body.error.code, 'PORTFOLIO_INCOMPLETE')

  profile.headline = 'Full-stack engineer'
  await profile.save()
  await Skill.create({ userId: user.id, name: 'React', category: 'Frontend', proficiency: 85 })
  response = await request(user, '/me/portfolio/submit', { method: 'POST', body: {} })
  assert.equal(response.status, 200)
  assert.equal(response.body.data.portfolio.status, 'submitted')
  response = await request(user, '/me/portfolio/submit', { method: 'POST', body: {} })
  assert.equal(response.status, 409)
  response = await request(user, '/me/profile', { method: 'PATCH', body: { headline: 'Changed while under review' } })
  assert.equal(response.status, 409)
  assert.equal(response.body.error.code, 'PORTFOLIO_LOCKED')
  response = await request(user, '/me/projects', { method: 'POST', body: { title: 'Should not be saved' } })
  assert.equal(response.status, 409)

  response = await request(user, '/admin/portfolios')
  assert.equal(response.status, 403)
  response = await request(user, `/admin/portfolios/${firstPortfolio.id}/review`, { method: 'PATCH', body: { status: 'approved' } })
  assert.equal(response.status, 403)
  response = await request(admin, '/admin/portfolios?status=pending')
  assert.equal(response.status, 200)
  assert.equal(response.body.data.pagination.total, 1)
  response = await request(admin, `/admin/portfolios/${firstPortfolio.id}`)
  assert.equal(response.status, 200)
  assert.equal(response.body.data.content.skills[0].name, 'React')
  response = await request(admin, `/admin/portfolios/${secondPortfolio.id}/review`, { method: 'PATCH', body: { status: 'approved' } })
  assert.equal(response.status, 409)

  response = await request(admin, `/admin/portfolios/${firstPortfolio.id}/review`, { method: 'PATCH', body: { status: 'rejected' } })
  assert.equal(response.status, 400)
  assert.equal(response.body.error.code, 'FEEDBACK_REQUIRED')
  response = await request(admin, `/admin/portfolios/${firstPortfolio.id}/review`, { method: 'PATCH', body: { status: 'rejected', feedback: 'Please add a project description.' } })
  assert.equal(response.status, 200)
  assert.equal(response.body.data.portfolio.status, 'rejected')
  assert.equal(String(response.body.data.portfolio.reviewedBy), String(admin.id))
  response = await request(user, '/me/portfolio/status')
  assert.equal(response.body.data.portfolio.adminFeedback, 'Please add a project description.')
  response = await request(admin, '/admin/portfolios?status=rejected')
  assert.equal(response.body.data.pagination.total, 1)
  response = await request(user, '/me/portfolio/submit', { method: 'POST', body: {} })
  assert.equal(response.status, 200)
  assert.equal(response.body.data.portfolio.status, 'submitted')
  assert.equal(response.body.data.portfolio.adminFeedback, '')

  response = await request(admin, `/admin/portfolios/${firstPortfolio.id}/review`, { method: 'PATCH', body: { status: 'approved' } })
  assert.equal(response.status, 200)
  response = await request(admin, '/admin/dashboard')
  assert.equal(response.body.data.pendingReviews, 0)
  assert.equal(response.body.data.approvedPortfolios, 1)
  response = await request(admin, '/admin/portfolios?status=approved&limit=1')
  assert.equal(response.body.data.pagination.total, 1)
  assert.equal(response.body.data.portfolios[0].status, 'approved')
  response = await request(admin, '/admin/portfolios?status=all&limit=1')
  assert.equal(response.body.data.pagination.totalPages, 2)
  response = await request(admin, `/admin/portfolios/${firstPortfolio.id}/publish`, { method: 'PATCH', body: { isPublished: true } })
  assert.equal(response.status, 200)
  assert.equal(response.body.data.portfolio.isPublished, true)
  response = await request(user, '/me/portfolio/share')
  assert.equal(response.body.data.isAvailable, true)
  assert.equal(response.body.data.publicUrl, 'https://portfolio.example.test/portfolio/workflow-user')
  await User.updateOne({ _id: user.id }, { $set: { username: 'workflow-user-new' } })
  response = await request(user, '/me/portfolio/share')
  assert.equal(response.body.data.publicUrl, 'https://portfolio.example.test/portfolio/workflow-user-new')
  response = await request(admin, `/admin/portfolios/${firstPortfolio.id}/review`, { method: 'PATCH', body: { status: 'rejected', feedback: 'Cannot review twice.' } })
  assert.equal(response.status, 409)
  response = await request(admin, `/admin/portfolios/${firstPortfolio.id}/publish`, { method: 'PATCH', body: { isPublished: false } })
  assert.equal(response.status, 200)
  assert.equal(response.body.data.portfolio.isPublished, false)
  response = await request(admin, `/admin/portfolios/${secondPortfolio.id}/publish`, { method: 'PATCH', body: { isPublished: true } })
  assert.equal(response.status, 409)

})
