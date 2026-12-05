const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const createApp = require('../app')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Portfolio = require('../models/Portfolio')
const Project = require('../models/Project')
const Skill = require('../models/Skill')
const SocialLink = require('../models/SocialLink')
const Resume = require('../models/Resume')
const Certificate = require('../models/Certificate')
const Education = require('../models/Education')
const Experience = require('../models/Experience')

const dbName = `portfolio_hub_public_${process.pid}_${Date.now()}`
const clientOrigin = 'http://localhost:5173'
let server
let baseUrl

async function get(path) {
  const response = await fetch(`${baseUrl}${path}`)
  return { status: response.status, body: await response.json() }
}

test('public portfolio endpoints expose only approved published content and whitelist private data', async t => {
  await mongoose.connect('mongodb://127.0.0.1:27017', { dbName, serverSelectionTimeoutMS: 5000 })
  t.after(async () => { if (server) await new Promise(resolve => server.close(resolve)); if (mongoose.connection.readyState === 1) { await mongoose.connection.dropDatabase(); await mongoose.disconnect() } })
  const [owner, draft, submitted, rejected, hidden, unpublished, contactOwner] = await User.create([
    { name: 'Visible Owner', email: 'public-owner@example.test', username: 'visible-owner', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Draft Owner', email: 'public-draft@example.test', username: 'draft-owner', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Submitted Owner', email: 'public-submitted@example.test', username: 'submitted-owner', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Rejected Owner', email: 'public-rejected@example.test', username: 'rejected-owner', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Hidden Owner', email: 'public-hidden@example.test', username: 'hidden-owner', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Unpublished Owner', email: 'public-unpublished@example.test', username: 'unpublished-owner', passwordHash: 'x'.repeat(60), role: 'user' },
    { name: 'Contact Owner', email: 'contact-owner@example.test', username: 'contact-owner', passwordHash: 'x'.repeat(60), role: 'user' },
  ])
  await Profile.create([
    { userId: owner.id, fullName: 'Visible Name', headline: 'Designer', location: 'Hyderabad', bio: 'Public biography', phone: '+911234567890', isPhonePublic: false, isEmailPublic: false },
    { userId: draft.id, fullName: 'Draft Name', headline: 'Draft' },
    { userId: submitted.id, fullName: 'Submitted Name', headline: 'Submitted' },
    { userId: rejected.id, fullName: 'Rejected Name', headline: 'Rejected' },
    { userId: hidden.id, fullName: 'Hidden Profile', headline: 'Invisible', isVisible: false },
    { userId: unpublished.id, fullName: 'Unpublished Profile', headline: 'Unpublished' },
    { userId: contactOwner.id, fullName: 'Contact Profile', headline: 'Contact', phone: '+911122233344', isPhonePublic: true, isEmailPublic: true },
  ])
  await Portfolio.create([
    { userId: owner.id, status: 'approved', isPublished: true, adminFeedback: 'internal feedback' },
    { userId: draft.id, status: 'draft', isPublished: false },
    { userId: submitted.id, status: 'submitted', isPublished: false },
    { userId: rejected.id, status: 'rejected', isPublished: false, adminFeedback: 'private review note' },
    { userId: hidden.id, status: 'approved', isPublished: true },
    { userId: unpublished.id, status: 'approved', isPublished: false },
    { userId: contactOwner.id, status: 'approved', isPublished: true },
  ])
  await Project.create([
    { userId: owner.id, title: 'Regular project', description: 'Regular', isFeatured: false },
    { userId: owner.id, title: 'Featured project', description: 'Featured', isFeatured: true },
  ])
  await Skill.create({ userId: owner.id, name: 'React', category: 'Frontend', proficiency: 90 })
  await SocialLink.create({ userId: owner.id, type: 'github', label: 'GitHub', url: 'https://github.com/visible-owner' })
  await Resume.create({ userId: owner.id, file: { url: 'https://cdn.example.test/private.pdf', publicId: 'private' }, originalName: 'private.pdf', size: 1000, isPublic: false })
  await Certificate.create({ userId: owner.id, title: 'Certificate', issuer: 'Issuer', file: { url: 'https://cdn.example.test/certificate.pdf', publicId: 'secret-id' } })
  await Education.create({ userId: owner.id, institution: 'University', qualification: 'Degree' })
  await Experience.create({ userId: owner.id, organization: 'Company', role: 'Engineer', startDate: new Date('2020-01-01') })

  const app = createApp({ clientOrigin, jwtSecret: 'public-route-test-secret-at-least-32-characters', cookieSecure: false })
  server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`

  const publicResponse = await get('/public/portfolios/visible-owner')
  assert.equal(publicResponse.status, 200)
  const publicJson = JSON.stringify(publicResponse.body)
  const portfolio = publicResponse.body.data.portfolio
  assert.equal(portfolio.profile.fullName, 'Visible Name')
  assert.equal(portfolio.profile.email, undefined)
  assert.equal(portfolio.profile.phone, undefined)
  assert.equal(portfolio.resume, undefined)
  assert.equal(portfolio.projects[0].title, 'Featured project')
  assert.equal(publicJson.includes('passwordHash'), false)
  assert.equal(publicJson.includes('adminFeedback'), false)
  assert.equal(publicJson.includes('publicId'), false)
  assert.equal(publicJson.includes('public-owner@example.test'), false)
  assert.equal(publicJson.includes('private.pdf'), false)
  assert.equal(publicJson.includes('_id'), false)

  for (const username of ['draft-owner', 'submitted-owner', 'rejected-owner', 'hidden-owner', 'unpublished-owner', 'unknown-user']) {
    const hiddenResponse = await get(`/public/portfolios/${username}`)
    assert.equal(hiddenResponse.status, 404)
    assert.deepEqual(hiddenResponse.body, publicResponse.body.error ? publicResponse.body : { success: false, error: { code: 'PUBLIC_PORTFOLIO_NOT_FOUND', message: 'Portfolio not found.' } })
  }

  const contact = await get('/public/portfolios/contact-owner')
  assert.equal(contact.status, 200)
  assert.equal(contact.body.data.portfolio.profile.email, 'contact-owner@example.test')
  assert.equal(contact.body.data.portfolio.profile.phone, '+911122233344')

  const search = await get('/public/portfolios?search=Visible&skill=React&page=1')
  assert.equal(search.status, 200)
  assert.equal(search.body.data.pagination.total, 1)
  assert.equal(search.body.data.portfolios[0].username, 'visible-owner')
  const skillMiss = await get('/public/portfolios?skill=Python')
  assert.equal(skillMiss.body.data.pagination.total, 0)
  const publicPage = await get('/public/portfolios?search=Hidden')
  assert.equal(publicPage.body.data.pagination.total, 0)
})
