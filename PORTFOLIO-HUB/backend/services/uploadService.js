const { randomUUID } = require('node:crypto')
const { Readable } = require('node:stream')
const cloudinary = require('cloudinary').v2

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

const IMAGE_TYPES = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']], ['image/png', ['.png']], ['image/webp', ['.webp']], ['image/gif', ['.gif']],
])
const PDF_TYPES = new Map([['application/pdf', ['.pdf']]])

function hasValidSignature(buffer, mimeType) {
  if (!buffer?.length) return false
  if (mimeType === 'application/pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-'
  if (mimeType === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  if (mimeType === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (mimeType === 'image/webp') return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  if (mimeType === 'image/gif') return ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString('ascii'))
  return false
}

function validateFile(file, kind) {
  const accepted = kind === 'image' ? IMAGE_TYPES : kind === 'pdf' ? PDF_TYPES : new Map([...IMAGE_TYPES, ...PDF_TYPES])
  const extension = require('node:path').extname(file.originalname || '').toLowerCase()
  const size = file.size ?? file.buffer?.length ?? 0
  const maxSize = file.mimetype === 'application/pdf' ? 5 * 1024 * 1024 : 2 * 1024 * 1024
  if (size > maxSize) {
    const error = new Error(`File exceeds the ${file.mimetype === 'application/pdf' ? '5 MB' : '2 MB'} limit.`)
    error.statusCode = 413
    throw error
  }
  if (!accepted.has(file.mimetype) || !accepted.get(file.mimetype).includes(extension)) {
    const error = new Error(kind === 'image' ? 'Choose a JPEG, PNG, WebP, or GIF image.' : kind === 'pdf' ? 'Choose a PDF file.' : 'Choose a PDF or supported image file.')
    error.statusCode = 400
    throw error
  }
  if (!hasValidSignature(file.buffer, file.mimetype)) {
    const error = new Error('The file contents do not match the selected file type.')
    error.statusCode = 400
    throw error
  }
  return file.mimetype === 'application/pdf' ? 'raw' : 'image'
}

function uploadFromBuffer(file, { kind }) {
  const resourceType = validateFile(file, kind)
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    const error = new Error('Cloudinary upload is not configured. Set the Cloudinary environment variables.')
    error.statusCode = 503
    throw error
  }
  const extension = require('node:path').extname(file.originalname).toLowerCase()
  const publicId = `portfolio-hub/${randomUUID()}${resourceType === 'raw' ? extension : ''}`
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      public_id: publicId,
      resource_type: resourceType,
      overwrite: false,
      unique_filename: false,
      filename_override: `upload${require('node:path').extname(file.originalname).toLowerCase()}`,
      ...(resourceType === 'image' ? { folder: 'portfolio-hub', public_id: randomUUID() } : {}),
    }, (error, result) => {
      if (error) return reject(Object.assign(new Error('Cloudinary could not store this file.'), { statusCode: 502, cause: error }))
      resolve({ url: result.secure_url, publicId: result.public_id, resourceType, originalName: file.originalname, size: file.size, mimeType: file.mimetype })
    })
    Readable.from([file.buffer]).pipe(stream)
  })
}

async function deleteAsset(publicId, resourceType = 'image') {
  if (!publicId) return
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true })
}

module.exports = { uploadFromBuffer, deleteAsset, validateFile, hasValidSignature }
