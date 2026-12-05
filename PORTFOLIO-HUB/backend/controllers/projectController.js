const mongoose = require('mongoose')
const Project = require('../models/Project')

const EDITABLE_FIELDS = ['title', 'description', 'technologies', 'githubUrl', 'liveUrl', 'startDate', 'endDate', 'isFeatured']
function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
function projectPayload(body) {
  const payload = Object.fromEntries(EDITABLE_FIELDS.filter(field => body[field] !== undefined).map(field => [field, body[field]]))
  if (body.imageUrl !== undefined) payload.image = body.imageUrl ? { url: body.imageUrl } : undefined
  return payload
}
async function list(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 9))
    const filter = { userId: req.authUser.id }
    if (req.query.search !== undefined) {
      if (typeof req.query.search !== 'string') return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Search must be a single text value.' } })
      const term = req.query.search.trim().slice(0, 100)
      if (term) { const regex = new RegExp(escapeRegex(term), 'i'); filter.$or = [{ title: regex }, { description: regex }, { technologies: regex }] }
    }
    const [projects, total] = await Promise.all([Project.find(filter).sort({ isFeatured: -1, updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Project.countDocuments(filter)])
    res.json({ success: true, data: { projects, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
  } catch (error) { next(error) }
}
async function create(req, res, next) {
  try { const project = await Project.create({ ...projectPayload(req.body), userId: req.authUser.id }); res.status(201).json({ success: true, data: { project } }) }
  catch (error) { next(error) }
}
async function getOne(req, res, next) {
  try { const project = await Project.findOne({ _id: req.params.id, userId: req.authUser.id }).lean(); if (!project) return res.status(404).json({ success: false, error: { code: 'PROJECT_NOT_FOUND', message: 'Project not found.' } }); res.json({ success: true, data: { project } }) }
  catch (error) { next(error) }
}
async function update(req, res, next) {
  try {
    const updates = projectPayload(req.body)
    if (!Object.keys(updates).length) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide project fields to update.' } })
    const project = await Project.findOne({ _id: req.params.id, userId: req.authUser.id })
    if (!project) return res.status(404).json({ success: false, error: { code: 'PROJECT_NOT_FOUND', message: 'Project not found.' } })
    const previousImage = project.image?.publicId ? (project.image.toObject ? project.image.toObject() : { ...project.image }) : null
    project.set(updates); await project.save()
    if (previousImage && project.image?.publicId !== previousImage.publicId) await require('../services/uploadService').deleteAsset(previousImage.publicId, 'image').catch(error => console.error('Unable to remove replaced project asset:', error.message))
    res.json({ success: true, data: { project } })
  } catch (error) { next(error) }
}
async function remove(req, res, next) {
  try { const project = await Project.findOneAndDelete({ _id: req.params.id, userId: req.authUser.id }); if (!project) return res.status(404).json({ success: false, error: { code: 'PROJECT_NOT_FOUND', message: 'Project not found.' } }); if (project.image?.publicId) await require('../services/uploadService').deleteAsset(project.image.publicId, 'image').catch(error => console.error('Unable to remove deleted project asset:', error.message)); res.json({ success: true, message: 'Project deleted.' }) }
  catch (error) { next(error) }
}
function validateId(req, res, next) { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_PROJECT_ID', message: 'Project ID is invalid.' } }); next() }
module.exports = { list, create, getOne, update, remove, validateId }
