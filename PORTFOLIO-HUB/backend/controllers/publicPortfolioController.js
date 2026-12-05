const mongoose = require('mongoose')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Project = require('../models/Project')
const Skill = require('../models/Skill')
const Certificate = require('../models/Certificate')
const Education = require('../models/Education')
const Experience = require('../models/Experience')
const SocialLink = require('../models/SocialLink')
const Resume = require('../models/Resume')
const Portfolio = require('../models/Portfolio')

const PUBLIC_NOT_FOUND = Object.freeze({ success: false, error: { code: 'PUBLIC_PORTFOLIO_NOT_FOUND', message: 'Portfolio not found.' } })
const objectId = id => new mongoose.Types.ObjectId(id)
const fileUrl = file => file?.url ? { url: file.url } : undefined

function serializePortfolio({ user, profile, projects, skills, certificates, education, experience, socialLinks, resume }) {
  const publicEmail = profile?.isEmailPublic ? user.email : undefined
  const publicPhone = profile?.isPhonePublic ? profile.phone : undefined
  return {
    username: user.username,
    profile: {
      fullName: profile.fullName || user.name,
      headline: profile.headline || '',
      location: profile.location || '',
      bio: profile.bio || '',
      profileImage: fileUrl(profile.profileImage),
      ...(publicEmail && { email: publicEmail }),
      ...(publicPhone && { phone: publicPhone }),
    },
    projects: projects.map(({ title, description, technologies, githubUrl, liveUrl, startDate, endDate, image, isFeatured }) => ({ title, description, technologies, githubUrl, liveUrl, startDate, endDate, image: fileUrl(image), isFeatured })),
    skills: skills.map(({ name, category, proficiency }) => ({ name, category, proficiency })),
    certificates: certificates.map(({ title, issuer, issueDate, credentialUrl, file }) => ({ title, issuer, issueDate, credentialUrl, file: fileUrl(file) })),
    education: education.map(({ institution, qualification, fieldOfStudy, startDate, endDate, currentlyStudying, description }) => ({ institution, qualification, fieldOfStudy, startDate, endDate, currentlyStudying, description })),
    experience: experience.map(({ organization, role, employmentType, startDate, endDate, currentlyWorking, description }) => ({ organization, role, employmentType, startDate, endDate, currentlyWorking, description })),
    socialLinks: socialLinks.map(({ type, label, url }) => ({ type, label, url })),
    ...(resume?.isPublic && resume.file?.url && { resume: { url: resume.file.url, originalName: resume.originalName } }),
  }
}

async function loadPublicPortfolio(user) {
  const userId = objectId(user._id)
  const [portfolio, profile, projects, skills, certificates, education, experience, socialLinks, resume] = await Promise.all([
    Portfolio.findOne({ userId, status: 'approved', isPublished: true }).select('userId status isPublished').lean(),
    Profile.findOne({ userId, isVisible: true }).select('fullName headline location bio profileImage isPhonePublic phone isEmailPublic').lean(),
    Project.find({ userId }).select('title description technologies githubUrl liveUrl startDate endDate image isFeatured').sort({ isFeatured: -1, createdAt: -1 }).lean(),
    Skill.find({ userId }).select('name category proficiency displayOrder').sort({ category: 1, displayOrder: 1 }).lean(),
    Certificate.find({ userId }).select('title issuer issueDate credentialUrl file').sort({ issueDate: -1, createdAt: -1 }).lean(),
    Education.find({ userId }).select('institution qualification fieldOfStudy startDate endDate currentlyStudying description').sort({ endDate: -1, startDate: -1 }).lean(),
    Experience.find({ userId }).select('organization role employmentType startDate endDate currentlyWorking description').sort({ endDate: -1, startDate: -1 }).lean(),
    SocialLink.find({ userId }).select('type label url').sort({ createdAt: 1 }).lean(),
    Resume.findOne({ userId, isPublic: true }).select('file.url originalName isPublic').lean(),
  ])
  if (!portfolio || !profile) return null
  return serializePortfolio({ user, profile, projects, skills, certificates, education, experience, socialLinks, resume })
}

function pattern(value) { return new RegExp(value.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }

async function getPublicPortfolio(req, res, next) {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase(), role: 'user', status: 'active', deletedAt: null }).select('_id name email username').lean()
    const result = user ? await loadPublicPortfolio(user) : null
    if (!result) return res.status(404).json(PUBLIC_NOT_FOUND)
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
    res.json({ success: true, data: { portfolio: result } })
  } catch (error) { next(error) }
}

async function searchPublicPortfolios(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(24, Math.max(1, Number.parseInt(req.query.limit, 10) || 12))
    if (req.query.search !== undefined && (typeof req.query.search !== 'string' || req.query.search.length > 100)) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Search must be 100 characters or fewer.' } })
    if (req.query.skill !== undefined && (typeof req.query.skill !== 'string' || req.query.skill.length > 80)) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Skill filter must be 80 characters or fewer.' } })
    const publicPortfolios = await Portfolio.find({ status: 'approved', isPublished: true }).select('userId').lean()
    let ids = publicPortfolios.map(item => item.userId.toString())
    if (!ids.length) return res.json({ success: true, data: { portfolios: [], pagination: { page, limit, total: 0, totalPages: 0 } } })
    const userFilter = { _id: { $in: ids }, role: 'user', status: 'active', deletedAt: null }
    const profileFilter = { userId: { $in: ids }, isVisible: true }
    const term = req.query.search?.trim()
    if (term) {
      const re = pattern(term)
      const [matchedUsers, matchedProfiles] = await Promise.all([
        User.find({ ...userFilter, $or: [{ username: re }, { name: re }] }).select('_id').lean(),
        Profile.find({ ...profileFilter, $or: [{ fullName: re }, { headline: re }, { location: re }] }).select('userId').lean(),
      ])
      const matched = new Set([...matchedUsers.map(x => x._id.toString()), ...matchedProfiles.map(x => x.userId.toString())])
      userFilter._id = { $in: [...matched] }
      profileFilter.userId = { $in: [...matched] }
    }
    if (req.query.skill?.trim()) {
      const re = pattern(req.query.skill)
      const matchingSkills = await Skill.find({ userId: userFilter._id, name: re }).distinct('userId')
      userFilter._id = { $in: matchingSkills }
      profileFilter.userId = { $in: matchingSkills }
    }
    const [users, visibleProfiles] = await Promise.all([
      User.find(userFilter).select('_id name username email').lean(),
      Profile.find(profileFilter).select('userId fullName headline location profileImage isEmailPublic isPhonePublic phone').lean(),
    ])
    const profileByUser = new Map(visibleProfiles.map(profile => [profile.userId.toString(), profile]))
    const candidates = users.filter(user => profileByUser.has(user._id.toString())).sort((a,b) => (profileByUser.get(a._id.toString()).fullName || a.name).localeCompare(profileByUser.get(b._id.toString()).fullName || b.name))
    const total = candidates.length
    const selected = candidates.slice((page - 1) * limit, page * limit)
    const portfolioCards = await Promise.all(selected.map(async user => {
      const profile = profileByUser.get(user._id.toString())
      const [skills, featured] = await Promise.all([
        Skill.find({ userId: user._id }).select('name category proficiency').sort({ category: 1, displayOrder: 1 }).lean(),
        Project.find({ userId: user._id, isFeatured: true }).select('title description image githubUrl liveUrl technologies isFeatured').sort({ createdAt: -1 }).limit(3).lean(),
      ])
      return { username: user.username, profile: { fullName: profile.fullName || user.name, headline: profile.headline || '', location: profile.location || '', profileImage: fileUrl(profile.profileImage) }, skills: skills.map(({ name, category }) => ({ name, category })), featuredProjects: featured.map(({ title, description, image, githubUrl, liveUrl, technologies }) => ({ title, description, image: fileUrl(image), githubUrl, liveUrl, technologies })) }
    }))
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
    res.json({ success: true, data: { portfolios: portfolioCards, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
  } catch (error) { next(error) }
}

module.exports = { getPublicPortfolio, searchPublicPortfolios }
