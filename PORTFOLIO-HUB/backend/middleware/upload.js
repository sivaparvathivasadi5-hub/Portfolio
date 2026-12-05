const multer = require('multer')
const path = require('node:path')
const { validateFile } = require('../services/uploadService')

const IMAGE_LIMIT = 2 * 1024 * 1024
const PDF_LIMIT = 5 * 1024 * 1024

function makeUploader(kind) {
  const limits = kind === 'image' ? IMAGE_LIMIT : kind === 'pdf' ? PDF_LIMIT : Math.max(IMAGE_LIMIT, PDF_LIMIT)
  const uploader = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: limits, files: 1, fields: 8 },
    fileFilter(req, file, callback) {
      try {
        const ext = path.extname(file.originalname || '').toLowerCase()
        const imageExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif']
        if (kind === 'image' && (!file.mimetype.startsWith('image/') || !imageExt.includes(ext))) throw Object.assign(new Error('Choose a JPEG, PNG, WebP, or GIF image.'), { statusCode: 400 })
        if (kind === 'pdf' && (file.mimetype !== 'application/pdf' || ext !== '.pdf')) throw Object.assign(new Error('Choose a PDF file.'), { statusCode: 400 })
        if (kind === 'document' && !(['application/pdf'].includes(file.mimetype) && ext === '.pdf') && !(file.mimetype.startsWith('image/') && imageExt.includes(ext))) throw Object.assign(new Error('Choose a PDF or supported image file.'), { statusCode: 400 })
        callback(null, true)
      } catch (error) { callback(error) }
    },
  }).single('file')
  return (req, res, next) => uploader(req, res, error => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') error = Object.assign(new Error(`File exceeds the ${kind === 'image' ? '2 MB' : kind === 'pdf' ? '5 MB' : '5 MB'} limit.`), { statusCode: 413 })
      return next(error)
    }
    if (!req.file) return next(Object.assign(new Error('Choose a file to upload.'), { statusCode: 400 }))
    try { validateFile(req.file, kind); next() } catch (validationError) { next(validationError) }
  })
}

module.exports = { imageUpload: makeUploader('image'), pdfUpload: makeUploader('pdf'), documentUpload: makeUploader('document'), IMAGE_LIMIT, PDF_LIMIT }
