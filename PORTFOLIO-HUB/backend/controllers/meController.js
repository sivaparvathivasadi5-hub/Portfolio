const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Project = require('../models/Project')
const Skill = require('../models/Skill')
const Certificate = require('../models/Certificate')
const { recordAudit } = require('../services/auditService')
const Portfolio = require('../models/Portfolio')

const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/
const SOCIAL_TYPES = ['github', 'linkedin', 'website', 'other']

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, username: user.username, role: user.role, status: user.status, preferredLanguage: user.preferredLanguage }
}

async function ensureProfile(userId, fallbackName) {
  let profile = await Profile.findOne({ userId })
  if (!profile) profile = await Profile.create({ userId, fullName: fallbackName })
  return profile
}

async function getDashboard(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.authUser.id)
    const [profile, socialCount, projects, skills, certificates, portfolio] = await Promise.all([
      Profile.findOne({ userId }).lean(),
      require('../models/SocialLink').countDocuments({ userId }),
      Project.countDocuments({ userId }), Skill.countDocuments({ userId }), Certificate.countDocuments({ userId }),
      Portfolio.findOne({ userId }).select('status isPublished').lean(),
    ])
    const completionItems = [
      Boolean(req.authUser.email), Boolean(req.authUser.username), Boolean(profile?.fullName?.trim()), Boolean(profile?.headline?.trim()),
      Boolean(profile?.phone?.trim()), Boolean(profile?.location?.trim()), Boolean(profile?.bio?.trim()), Boolean(profile?.profileImage?.url?.trim()), socialCount > 0,
    ]
    const completed = completionItems.filter(Boolean).length
    res.json({ success: true, data: { user: safeUser(req.authUserDoc), profileCompletion: { percentage: Math.round((completed / completionItems.length) * 100), completed, total: completionItems.length }, totalProjects: projects, totalSkills: skills, totalCertificates: certificates, portfolioStatus: portfolio?.status || 'draft', isPublished: Boolean(portfolio?.isPublished) } })
  } catch (error) { next(error) }
}

async function getProfile(req, res, next) {
  try {
    const profile = await ensureProfile(req.authUser.id, req.authUser.name)
    res.json({ success: true, data: { ...profile.toObject(), email: req.authUser.email, username: req.authUser.username } })
  } catch (error) { next(error) }
}

async function getPortfolioShare(req, res, next) {
  try {
    const [portfolio, profile] = await Promise.all([
      Portfolio.findOne({ userId: req.authUser.id, status: 'approved', isPublished: true }).select('status isPublished').lean(),
      Profile.findOne({ userId: req.authUser.id, isVisible: true }).select('_id').lean(),
    ])
    const publicBaseUrl = req.app.locals.publicBaseUrl
    if (!publicBaseUrl) return res.status(503).json({ success: false, error: { code: 'PUBLIC_BASE_URL_NOT_CONFIGURED', message: 'Public portfolio URL is not configured.' } })
    const isAvailable = Boolean(portfolio && profile && req.authUserDoc?.username)
    res.set('Cache-Control', 'no-store')
    res.json({ success: true, data: { isAvailable, publicUrl: isAvailable ? `${publicBaseUrl}/portfolio/${encodeURIComponent(req.authUserDoc.username)}` : null } })
  } catch (error) { next(error) }
}

async function updateLanguage(req, res, next) {
  try {
    const preferredLanguage = req.body?.preferredLanguage
    if (!['en', 'te', 'hi'].includes(preferredLanguage)) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Choose English, Telugu, or Hindi.' } })
    req.authUserDoc.preferredLanguage = preferredLanguage
    await req.authUserDoc.save()
    res.json({ success: true, data: { preferredLanguage } })
  } catch (error) { next(error) }
}

async function changePassword(req, res, next) {
  try {
    const user = await User.findById(req.authUser.id).select('+passwordHash +authVersion')
    if (!user) return res.status(401).json({ success: false, error: { code: 'SESSION_EXPIRED', message: 'Your session has expired. Please sign in again.' } })
    const matches = await bcrypt.compare(req.body.currentPassword, user.passwordHash)
    if (!matches) return res.status(400).json({ success: false, error: { code: 'CURRENT_PASSWORD_INCORRECT', message: 'Current password is incorrect.' } })
    if (req.body.currentPassword === req.body.newPassword) return res.status(400).json({ success: false, error: { code: 'PASSWORD_UNCHANGED', message: 'Choose a password different from your current password.' } })
    user.passwordHash = await bcrypt.hash(req.body.newPassword, 12)
    user.authVersion += 1
    await user.save()
    const cookieSecure = process.env.NODE_ENV === 'production'
    res.clearCookie('portfolio_hub_session', { httpOnly: true, secure: cookieSecure, sameSite: cookieSecure ? 'none' : 'strict', path: '/api/v1' })
    await recordAudit(req, { action: 'user.password_changed', targetType: 'user', targetId: user._id, metadata: { sessionsRevoked: true } })
    res.json({ success: true, data: { reauthenticationRequired: true } })
  } catch (error) { next(error) }
}

async function updatePublicVisibility(req, res, next) {
  try {
    if (typeof req.body.isVisible !== 'boolean' || Object.keys(req.body).some(key => key !== 'isVisible')) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide only isVisible as true or false.' } })
    const profile = await ensureProfile(req.authUser.id, req.authUser.name)
    profile.isVisible = req.body.isVisible
    await profile.save()
    res.json({ success: true, data: { isVisible: profile.isVisible } })
  } catch (error) { next(error) }
}

async function checkUsername(req, res, next) {
  try {
    const username = typeof req.query.username === 'string' ? req.query.username.trim().toLowerCase() : ''
    if (!USERNAME_PATTERN.test(username)) return res.status(400).json({ success: false, error: { code: 'INVALID_USERNAME', message: 'Use 3–30 lowercase letters, numbers, or hyphens. Do not start or end with a hyphen.' } })
    const existing = await User.exists({ username, _id: { $ne: req.authUser.id } })
    res.json({ success: true, data: { username, available: !existing } })
  } catch (error) { next(error) }
}

async function updateProfile(req, res, next) {
  try {
    const userId = req.authUser.id
    const userUpdates = {}
    const profile = await ensureProfile(userId, req.authUser.name)
    const previousImage = profile.profileImage?.publicId ? (profile.profileImage.toObject ? profile.profileImage.toObject() : { ...profile.profileImage }) : null
    const profileFields = ['fullName', 'headline', 'phone', 'location', 'bio', 'isPhonePublic', 'isEmailPublic', 'isVisible']
    for (const field of profileFields) if (req.body[field] !== undefined) profile.set(field, req.body[field])
    if (req.body.profileImageUrl !== undefined && req.body.profileImageUrl.trim() !== (profile.profileImage?.url || '')) profile.profileImage = req.body.profileImageUrl ? { url: req.body.profileImageUrl.trim() } : undefined
    if (req.body.email !== undefined) userUpdates.email = req.body.email.trim().toLowerCase()
    if (req.body.username !== undefined && req.body.username.trim().toLowerCase() !== req.authUser.username) userUpdates.username = req.body.username.trim().toLowerCase()
    if (Object.keys(req.body).length === 0) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide at least one profile field to update.' } })

    await profile.validate()
    let updatedUser = req.authUserDoc
    if (Object.keys(userUpdates).length) {
      updatedUser = await User.findOneAndUpdate({ _id: userId, role: 'user', status: 'active', deletedAt: null }, { $set: userUpdates }, { new: true, runValidators: true })
      if (!updatedUser) return res.status(401).json({ success: false, error: { code: 'SESSION_EXPIRED', message: 'Your account is no longer available.' } })
    }
    await profile.save()
    if (previousImage && profile.profileImage?.publicId !== previousImage.publicId) await require('../services/uploadService').deleteAsset(previousImage.publicId, previousImage.resourceType || 'image').catch(error => console.error('Unable to remove replaced profile image:', error.message))
    res.json({ success: true, data: { ...profile.toObject(), email: updatedUser.email, username: updatedUser.username } })
  } catch (error) { next(error) }
}

function normalizeSocialType(type) { return SOCIAL_TYPES.includes(type) ? type : null }

async function listSocialLinks(req, res, next) {
  try { const links = await require('../models/SocialLink').find({ userId: req.authUser.id }).sort({ createdAt: 1 }).lean(); res.json({ success: true, data: { socialLinks: links } }) }
  catch (error) { next(error) }
}

async function addSocialLink(req, res, next) {
  try {
    const SocialLink = require('../models/SocialLink')
    const link = await SocialLink.create({ userId: req.authUser.id, type: normalizeSocialType(req.body.type), label: req.body.label?.trim(), url: req.body.url.trim() })
    res.status(201).json({ success: true, data: { socialLink: link } })
  } catch (error) { next(error) }
}

async function updateSocialLink(req, res, next) {
  try {
    if (!Object.keys(req.body || {}).length) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide at least one social link field to update.' } })
    const SocialLink = require('../models/SocialLink')
    const link = await SocialLink.findOne({ _id: req.params.id, userId: req.authUser.id })
    if (!link) return res.status(404).json({ success: false, error: { code: 'SOCIAL_LINK_NOT_FOUND', message: 'Social link not found.' } })
    for (const field of ['type', 'label', 'url']) if (req.body[field] !== undefined) link[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field]
    await link.save()
    res.json({ success: true, data: { socialLink: link } })
  } catch (error) { next(error) }
}

async function deleteSocialLink(req, res, next) {
  try {
    const SocialLink = require('../models/SocialLink')
    const result = await SocialLink.deleteOne({ _id: req.params.id, userId: req.authUser.id })
    if (!result.deletedCount) return res.status(404).json({ success: false, error: { code: 'SOCIAL_LINK_NOT_FOUND', message: 'Social link not found.' } })
    res.json({ success: true, message: 'Social link removed.' })
  } catch (error) { next(error) }
}

module.exports = { getDashboard, getProfile, getPortfolioShare, updateLanguage, changePassword, updatePublicVisibility, updateProfile, checkUsername, listSocialLinks, addSocialLink, updateSocialLink, deleteSocialLink }
