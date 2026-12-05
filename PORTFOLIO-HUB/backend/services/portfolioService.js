const Profile = require('../models/Profile')
const Project = require('../models/Project')
const Skill = require('../models/Skill')
const Certificate = require('../models/Certificate')
const Education = require('../models/Education')
const Experience = require('../models/Experience')
const SocialLink = require('../models/SocialLink')
const Resume = require('../models/Resume')
const User = require('../models/User')

async function getPortfolioContent(userId, { includePrivateResume = false } = {}) {
  const [user, profileDoc, projects, skills, certificates, education, experience, socialLinks, resumeDoc] = await Promise.all([
    User.findById(userId).select('name email username role status').lean(),
    Profile.findOne({ userId }).lean(),
    Project.find({ userId }).sort({ isFeatured: -1, createdAt: -1 }).lean(),
    Skill.find({ userId }).sort({ category: 1, displayOrder: 1, createdAt: 1 }).lean(),
    Certificate.find({ userId }).sort({ issueDate: -1, createdAt: -1 }).lean(),
    Education.find({ userId }).sort({ endDate: -1, startDate: -1 }).lean(),
    Experience.find({ userId }).sort({ endDate: -1, startDate: -1 }).lean(),
    SocialLink.find({ userId }).sort({ createdAt: 1 }).lean(),
    Resume.findOne({ userId }).lean(),
  ])
  const profile = profileDoc ? { ...profileDoc, email: user?.email, username: user?.username } : null
  return { owner: user ? { name: user.name, email: user.email, username: user.username, status: user.status } : null, profile, projects, skills, certificates, education, experience, socialLinks, resume: resumeDoc && (includePrivateResume || resumeDoc.isPublic) ? resumeDoc : null }
}

function getRequirements(content) {
  const profile = Boolean(content.profile?.fullName?.trim())
  const headline = Boolean(content.profile?.headline?.trim())
  const work = content.projects.length > 0 || content.skills.length > 0
  return {
    ready: profile && headline && work,
    items: [
      { key: 'profile', label: 'Complete your profile name', complete: profile },
      { key: 'headline', label: 'Add a professional headline', complete: headline },
      { key: 'work', label: 'Add at least one project or skill', complete: work },
    ],
  }
}

module.exports = { getPortfolioContent, getRequirements }
