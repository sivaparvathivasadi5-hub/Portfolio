const test = require('node:test')
const assert = require('node:assert/strict')
const express = require('express')
const { imageUpload, pdfUpload, IMAGE_LIMIT, PDF_LIMIT } = require('../middleware/upload')
const { validateFile } = require('../services/uploadService')

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0, 73, 72, 68, 70])
const pdf = Buffer.from('%PDF-1.7\nminimal')

async function runMiddleware(middleware, file) {
  const app = express()
  app.post('/upload', middleware, (req, res) => res.status(201).json({ success: true }))
  app.use((error, req, res, next) => res.status(error.statusCode || 500).json({ error: error.message }))
  const server = app.listen(0)
  try {
    await new Promise(resolve => server.once('listening', resolve))
    const body = new FormData()
    body.append('file', new Blob([file.buffer], { type: file.type }), file.name)
    const response = await fetch(`http://127.0.0.1:${server.address().port}/upload`, { method: 'POST', body })
    return { status: response.status, body: await response.json() }
  } finally { await new Promise(resolve => server.close(resolve)) }
}

test('file signature validation rejects MIME/extension spoofing', () => {
  assert.equal(validateFile({ originalname: 'cv.pdf', mimetype: 'application/pdf', buffer: pdf }, 'pdf'), 'raw')
  assert.throws(() => validateFile({ originalname: 'fake.pdf', mimetype: 'application/pdf', buffer: png }, 'pdf'), /contents do not match/)
  assert.throws(() => validateFile({ originalname: 'fake.png', mimetype: 'text/plain', buffer: png }, 'image'), /Choose a JPEG/)
  assert.throws(() => validateFile({ originalname: 'image.jpg', mimetype: 'image/png', buffer: png }, 'image'), /Choose a JPEG/)
})

test('Multer accepts a valid image and rejects invalid and oversized uploads', async () => {
  assert.equal(IMAGE_LIMIT, 2 * 1024 * 1024)
  assert.equal(PDF_LIMIT, 5 * 1024 * 1024)
  assert.equal((await runMiddleware(imageUpload, { name: 'avatar.png', type: 'image/png', buffer: png })).status, 201)
  const badType = await runMiddleware(imageUpload, { name: 'payload.txt', type: 'text/plain', buffer: Buffer.from('hello') })
  assert.equal(badType.status, 400)
  const badSignature = await runMiddleware(pdfUpload, { name: 'resume.pdf', type: 'application/pdf', buffer: png })
  assert.equal(badSignature.status, 400)
  const tooLarge = await runMiddleware(imageUpload, { name: 'large.png', type: 'image/png', buffer: Buffer.concat([png, Buffer.alloc(IMAGE_LIMIT)]) })
  assert.equal(tooLarge.status, 413)
})

test('resume replacement deletes the previous Cloudinary asset after saving its replacement', async () => {
  const Resume = require('../models/Resume')
  const uploads = require('../services/uploadService')
  const controller = require('../controllers/uploadController')
  const originalFindOne = Resume.findOne
  const originalUpload = uploads.uploadFromBuffer
  const originalDelete = uploads.deleteAsset
  const deleted = []
  const record = { file: { url: 'https://cloudinary.test/old.pdf', publicId: 'old-resume.pdf', resourceType: 'raw' }, save: async () => {} }
  Resume.findOne = async () => record
  uploads.uploadFromBuffer = async () => ({ url: 'https://cloudinary.test/new.pdf', publicId: 'new-resume.pdf', resourceType: 'raw', originalName: 'new.pdf', size: pdf.length, mimeType: 'application/pdf' })
  uploads.deleteAsset = async (id, type) => deleted.push([id, type])
  try {
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this }, json(value) { this.body = value; return this } }
    await controller.uploadResume({ authUser: { id: 'user-a' }, file: { originalname: 'new.pdf', mimetype: 'application/pdf', size: pdf.length, buffer: pdf } }, response, error => { throw error })
    assert.equal(record.file.publicId, 'new-resume.pdf')
    assert.deepEqual(deleted, [['old-resume.pdf', 'raw']])
  } finally { Resume.findOne = originalFindOne; uploads.uploadFromBuffer = originalUpload; uploads.deleteAsset = originalDelete }
})

test('project image replacement is owner-scoped and removes its old image', async () => {
  const Project = require('../models/Project')
  const uploads = require('../services/uploadService')
  const controller = require('../controllers/uploadController')
  const originalFindOne = Project.findOne
  const originalUpload = uploads.uploadFromBuffer
  const originalDelete = uploads.deleteAsset
  const deleted = []
  const project = { image: { url: 'https://cloudinary.test/old.png', publicId: 'old-image', resourceType: 'image' }, save: async () => {} }
  Project.findOne = async filter => { assert.equal(filter.userId, 'user-a'); return project }
  uploads.uploadFromBuffer = async () => ({ url: 'https://cloudinary.test/new.png', publicId: 'new-image', resourceType: 'image', originalName: 'new.png', size: png.length })
  uploads.deleteAsset = async (id, type) => deleted.push([id, type])
  try {
    const response = { json(value) { this.body = value; return this } }
    await controller.uploadProjectImage({ authUser: { id: 'user-a' }, params: { id: 'project-a' }, file: { originalname: 'new.png', mimetype: 'image/png', size: png.length, buffer: png } }, response, error => { throw error })
    assert.equal(project.image.publicId, 'new-image')
    assert.deepEqual(deleted, [['old-image', 'image']])
  } finally { Project.findOne = originalFindOne; uploads.uploadFromBuffer = originalUpload; uploads.deleteAsset = originalDelete }
})

test('owner-scoped record deletion removes its stored Cloudinary file', async () => {
  const uploads = require('../services/uploadService')
  const createController = require('../controllers/ownedRecordController')
  const originalDelete = uploads.deleteAsset
  const deleted = []
  uploads.deleteAsset = async (id, type) => deleted.push([id, type])
  const controller = createController({ Model: { findOneAndDelete: async filter => { assert.equal(filter.userId, 'user-a'); return { file: { publicId: 'certificate.pdf', mimeType: 'application/pdf' } } } }, resource: 'certificates', singular: 'certificate', sort: {} })
  try {
    const response = { json(value) { this.body = value; return this } }
    await controller.remove({ params: { id: 'cert-1' }, authUser: { id: 'user-a' } }, response, error => { throw error })
    assert.deepEqual(deleted, [['certificate.pdf', 'raw']])
  } finally { uploads.deleteAsset = originalDelete }
})

test('public resume lookup never returns a private resume', async () => {
  const User = require('../models/User')
  const Resume = require('../models/Resume')
  const controller = require('../controllers/uploadController')
  const originalUserFind = User.findOne
  const originalResumeFind = Resume.findOne
  User.findOne = () => ({ select: () => ({ lean: async () => ({ _id: 'user-b' }) }) })
  Resume.findOne = () => ({ select: () => ({ lean: async () => null }) })
  try {
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this }, json(value) { this.body = value; return this } }
    await controller.publicResume({ params: { username: 'user-b' } }, response, error => { throw error })
    assert.equal(response.statusCode, 404)
    assert.equal(response.body.data, undefined)
  } finally { User.findOne = originalUserFind; Resume.findOne = originalResumeFind }
})
