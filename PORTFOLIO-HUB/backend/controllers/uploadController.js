const Resume = require('../models/Resume')
const Profile = require('../models/Profile')
const Project = require('../models/Project')
const Certificate = require('../models/Certificate')
const User = require('../models/User')
const uploads = require('../services/uploadService')

async function replaceAsset(record, field, file, resourceType) {
  const previous = record[field]
  const stored = await uploads.uploadFromBuffer(file, { kind: resourceType === 'raw' ? 'pdf' : 'image' })
  try {
    record[field] = { url: stored.url, publicId: stored.publicId, ...(field === 'file' && { originalName: stored.originalName, size: stored.size, mimeType: stored.mimeType, resourceType: stored.resourceType }) }
    if (field === 'file') { record.originalName = stored.originalName; record.size = stored.size; record.uploadedAt = new Date() }
    await record.save()
  } catch (error) {
    await uploads.deleteAsset(stored.publicId, stored.resourceType).catch(() => {})
    throw error
  }
  if (previous?.publicId) await uploads.deleteAsset(previous.publicId, previous.resourceType || (previous.mimeType === 'application/pdf' ? 'raw' : 'image')).catch(error => console.error('Unable to remove replaced Cloudinary asset:', error.message))
  return stored
}

async function uploadProfileImage(req, res, next) {
  try {
    const profile = await Profile.findOne({ userId: req.authUser.id })
    if (!profile) return res.status(404).json({ success: false, error: { code: 'PROFILE_NOT_FOUND', message: 'Profile not found.' } })
    const stored = await replaceAsset(profile, 'profileImage', req.file, 'image')
    res.json({ success: true, data: { profileImage: profile.profileImage, originalName: stored.originalName, size: stored.size } })
  } catch (error) { next(error) }
}

async function uploadProjectImage(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.authUser.id })
    if (!project) return res.status(404).json({ success: false, error: { code: 'PROJECT_NOT_FOUND', message: 'Project not found.' } })
    const stored = await replaceAsset(project, 'image', req.file, 'image')
    res.json({ success: true, data: { image: project.image, originalName: stored.originalName, size: stored.size } })
  } catch (error) { next(error) }
}

async function uploadCertificateFile(req, res, next) {
  try {
    const certificate = await Certificate.findOne({ _id: req.params.id, userId: req.authUser.id })
    if (!certificate) return res.status(404).json({ success: false, error: { code: 'CERTIFICATE_NOT_FOUND', message: 'Certificate not found.' } })
    const stored = await replaceAsset(certificate, 'file', req.file, req.file.mimetype === 'application/pdf' ? 'raw' : 'image')
    res.json({ success: true, data: { file: certificate.file } })
  } catch (error) { next(error) }
}

async function uploadResume(req, res, next) {
  try {
    let resume = await Resume.findOne({ userId: req.authUser.id })
    if (!resume) resume = new Resume({ userId: req.authUser.id, isPublic: false })
    const stored = await replaceAsset(resume, 'file', req.file, 'raw')
    res.json({ success: true, data: { resume } })
  } catch (error) { next(error) }
}

async function getResume(req, res, next) {
  try { const resume = await Resume.findOne({ userId: req.authUser.id }).lean(); res.json({ success: true, data: { resume } }) }
  catch (error) { next(error) }
}

async function setResumeVisibility(req, res, next) {
  try {
    if (typeof req.body.isPublic !== 'boolean') return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'isPublic must be true or false.' } })
    const resume = await Resume.findOneAndUpdate({ userId: req.authUser.id }, { $set: { isPublic: req.body.isPublic } }, { new: true, runValidators: true })
    if (!resume) return res.status(404).json({ success: false, error: { code: 'RESUME_NOT_FOUND', message: 'Upload a resume before changing its visibility.' } })
    res.json({ success: true, data: { resume } })
  } catch (error) { next(error) }
}

async function deleteResume(req, res, next) {
  try {
    const resume = await Resume.findOneAndDelete({ userId: req.authUser.id })
    if (!resume) return res.status(404).json({ success: false, error: { code: 'RESUME_NOT_FOUND', message: 'Resume not found.' } })
    if (resume.file?.publicId) await uploads.deleteAsset(resume.file.publicId, 'raw').catch(error => console.error('Unable to remove deleted resume asset:', error.message))
    res.json({ success: true, message: 'Resume deleted.' })
  } catch (error) { next(error) }
}

async function publicResume(req, res, next) {
  try {
    const user = await User.findOne({ username: req.params.username, status: 'active', deletedAt: null }).select('_id').lean()
    if (!user) return res.status(404).json({ success: false, error: { code: 'RESUME_NOT_FOUND', message: 'Public resume not found.' } })
    const resume = await Resume.findOne({ userId: user._id, isPublic: true }).select('file originalName size uploadedAt').lean()
    if (!resume) return res.status(404).json({ success: false, error: { code: 'RESUME_NOT_FOUND', message: 'Public resume not found.' } })
    res.json({ success: true, data: { resume } })
  } catch (error) { next(error) }
}

module.exports = { uploadProfileImage, uploadProjectImage, uploadCertificateFile, uploadResume, getResume, setResumeVisibility, deleteResume, publicResume }
