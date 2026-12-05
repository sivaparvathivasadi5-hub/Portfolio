const { body } = require('express-validator')
const Certificate = require('../models/Certificate')
const makeRecordRoutes = require('./ownedRecordRoutes')
const uploadController = require('../controllers/uploadController')
const { documentUpload } = require('../middleware/upload')

const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']
const fileFields = ['fileUrl', 'fileName', 'fileSize', 'fileMimeType', 'removeFile']
const editableFields = ['title', 'issuer', 'issueDate', 'credentialUrl', ...fileFields]
const fields = (partial = false) => {
  const optional = chain => partial ? chain.optional({ values: 'falsy' }) : chain.optional({ values: 'falsy' })
  return [
    (partial ? body('title').optional({ values: 'falsy' }) : body('title')).trim().isLength({ min: 2, max: 180 }).withMessage('Title must be 2–180 characters.'),
    (partial ? body('issuer').optional({ values: 'falsy' }) : body('issuer')).trim().isLength({ min: 2, max: 160 }).withMessage('Issuer must be 2–160 characters.'),
    optional(body('issueDate')).isISO8601({ strict: true }).withMessage('Issue date must be a valid date.').bail().toDate(),
    optional(body('credentialUrl')).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Credential URL must be a valid http or https URL.'),
    optional(body('fileUrl')).isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('File URL must be a valid http or https URL.'),
    optional(body('fileName')).isString().trim().isLength({ min: 1, max: 255 }).withMessage('File name must be 1–255 characters.'),
    optional(body('fileSize')).isInt({ min: 1, max: 5 * 1024 * 1024 }).withMessage('Certificate file must be 5 MB or smaller.').toInt(),
    optional(body('fileMimeType')).isIn(FILE_TYPES).withMessage('Certificate must be a PDF, JPEG, PNG, WebP, or GIF file.'),
    optional(body('removeFile')).isBoolean().withMessage('removeFile must be true or false.').toBoolean(),
    body().custom((value, { req }) => Object.keys(req.body || {}).every(key => editableFields.includes(key))).withMessage('One or more certificate fields are not editable.'),
  ]
}
function mapInput(body) {
  const result = Object.fromEntries(['title', 'issuer', 'issueDate', 'credentialUrl'].filter(key => body[key] !== undefined).map(key => [key, body[key]]))
  if (body.removeFile === true) result.file = undefined
  else if (fileFields.some(key => body[key] !== undefined)) {
    const file = {}
    if (body.fileUrl) file.url = body.fileUrl
    if (body.filePublicId) file.publicId = body.filePublicId
    if (body.fileName) file.originalName = body.fileName
    if (body.fileSize !== undefined) file.size = body.fileSize
    if (body.fileMimeType) file.mimeType = body.fileMimeType
    result.file = Object.keys(file).length ? file : undefined
  }
  return result
}

module.exports = makeRecordRoutes({ Model: Certificate, resource: 'certificates', singular: 'certificate', sort: { issueDate: -1, createdAt: -1 }, fields: editableFields, validateCreate: fields(false), validateUpdate: fields(true), mapInput, extraRoutes(router, controller) { router.post('/:id/file', controller.validateId, documentUpload, uploadController.uploadCertificateFile) } })
