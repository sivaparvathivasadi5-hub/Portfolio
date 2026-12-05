const mongoose = require('mongoose')

function createOwnedRecordController({ Model, resource, singular, sort, mapInput = body => body }) {
  async function list(req, res, next) {
    try {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10))
      const filter = { userId: req.authUser.id }
      const [records, total] = await Promise.all([
        Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
        Model.countDocuments(filter),
      ])
      res.json({ success: true, data: { [resource]: records, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } })
    } catch (error) { next(error) }
  }

  async function create(req, res, next) {
    try {
      const record = await Model.create({ ...mapInput(req.body), userId: req.authUser.id })
      res.status(201).json({ success: true, data: { [singular]: record } })
    } catch (error) { next(error) }
  }

  async function getOne(req, res, next) {
    try {
      const record = await Model.findOne({ _id: req.params.id, userId: req.authUser.id }).lean()
      if (!record) return res.status(404).json({ success: false, error: { code: `${singular.toUpperCase()}_NOT_FOUND`, message: `${singular} not found.` } })
      res.json({ success: true, data: { [singular]: record } })
    } catch (error) { next(error) }
  }

  async function update(req, res, next) {
    try {
      const updates = mapInput(req.body)
      if (!Object.keys(updates).length) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: `Provide ${singular} fields to update.` } })
      const record = await Model.findOne({ _id: req.params.id, userId: req.authUser.id })
      if (!record) return res.status(404).json({ success: false, error: { code: `${singular.toUpperCase()}_NOT_FOUND`, message: `${singular} not found.` } })
      const oldAsset = record.file?.publicId ? (record.file.toObject ? record.file.toObject() : { ...record.file }) : null
      record.set(updates)
      await record.save()
      if (oldAsset && (!record.file?.publicId || record.file.publicId !== oldAsset.publicId)) await require('../services/uploadService').deleteAsset(oldAsset.publicId, oldAsset.resourceType || (oldAsset.mimeType === 'application/pdf' ? 'raw' : 'image')).catch(error => console.error(`Unable to remove replaced ${singular} asset:`, error.message))
      res.json({ success: true, data: { [singular]: record } })
    } catch (error) { next(error) }
  }

  async function remove(req, res, next) {
    try {
      const record = await Model.findOneAndDelete({ _id: req.params.id, userId: req.authUser.id })
      if (!record) return res.status(404).json({ success: false, error: { code: `${singular.toUpperCase()}_NOT_FOUND`, message: `${singular} not found.` } })
      if (record.file?.publicId || record.image?.publicId) {
        const asset = record.file || record.image
        await require('../services/uploadService').deleteAsset(asset.publicId, asset.resourceType || (asset.mimeType === 'application/pdf' ? 'raw' : 'image')).catch(error => console.error(`Unable to remove deleted ${singular} asset:`, error.message))
      }
      res.json({ success: true, message: `${singular} deleted.` })
    } catch (error) { next(error) }
  }

  function validateId(req, res, next) {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: { code: 'INVALID_RECORD_ID', message: 'Record ID is invalid.' } })
    next()
  }

  return { list, create, getOne, update, remove, validateId }
}

module.exports = createOwnedRecordController
