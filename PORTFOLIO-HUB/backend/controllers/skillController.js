const mongoose = require('mongoose')
const Skill = require('../models/Skill')
const FIELDS = ['name', 'category', 'proficiency', 'displayOrder']

async function list(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1), limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50)), filter = { userId: req.authUser.id }
    if (req.query.category !== undefined) { if (typeof req.query.category !== 'string') return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Category must be a single text value.' } }); if (req.query.category.trim()) filter.category = req.query.category.trim() }
    const [skills, total] = await Promise.all([Skill.find(filter).sort({ category: 1, displayOrder: 1, name: 1 }).skip((page - 1) * limit).limit(limit).lean(), Skill.countDocuments(filter)])
    res.json({ success: true, data: { skills, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
  } catch (error) { next(error) }
}
async function create(req, res, next) {
  try { const skill = await Skill.create({ name: req.body.name, category: req.body.category, proficiency: req.body.proficiency, displayOrder: req.body.displayOrder ?? 0, userId: req.authUser.id }); res.status(201).json({ success: true, data: { skill } }) }
  catch (error) { next(error) }
}
async function getOne(req, res, next) {
  try { const skill = await Skill.findOne({ _id: req.params.id, userId: req.authUser.id }).lean(); if (!skill) return res.status(404).json({ success: false, error: { code: 'SKILL_NOT_FOUND', message: 'Skill not found.' } }); res.json({ success: true, data: { skill } }) }
  catch (error) { next(error) }
}
async function update(req, res, next) {
  try {
    const updates = Object.fromEntries(FIELDS.filter(field => req.body[field] !== undefined).map(field => [field, req.body[field]]))
    if (!Object.keys(updates).length) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Provide skill fields to update.' } })
    const skill = await Skill.findOne({ _id: req.params.id, userId: req.authUser.id }); if (!skill) return res.status(404).json({ success: false, error: { code: 'SKILL_NOT_FOUND', message: 'Skill not found.' } })
    skill.set(updates); await skill.save(); res.json({ success: true, data: { skill } })
  } catch (error) { next(error) }
}
async function remove(req, res, next) {
  try { const result = await Skill.deleteOne({ _id: req.params.id, userId: req.authUser.id }); if (!result.deletedCount) return res.status(404).json({ success: false, error: { code: 'SKILL_NOT_FOUND', message: 'Skill not found.' } }); res.json({ success: true, message: 'Skill deleted.' }) }
  catch (error) { next(error) }
}
function validateId(req, res, next) { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_SKILL_ID', message: 'Skill ID is invalid.' } }); next() }
module.exports = { list, create, getOne, update, remove, validateId }
