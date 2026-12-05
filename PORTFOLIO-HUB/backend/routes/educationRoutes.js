const { body } = require('express-validator')
const Education = require('../models/Education')
const makeRecordRoutes = require('./ownedRecordRoutes')

const editableFields = ['institution', 'qualification', 'fieldOfStudy', 'startDate', 'endDate', 'description', 'currentlyStudying']
const fields = (partial = false) => {
  const optional = chain => chain.optional({ values: 'falsy' })
  return [
    (partial ? body('institution').optional({ values: 'falsy' }) : body('institution')).trim().isLength({ min: 2, max: 180 }).withMessage('Institution must be 2–180 characters.'),
    (partial ? body('qualification').optional({ values: 'falsy' }) : body('qualification')).trim().isLength({ min: 2, max: 160 }).withMessage('Qualification must be 2–160 characters.'),
    optional(body('fieldOfStudy')).trim().isLength({ max: 160 }).withMessage('Field of study must be at most 160 characters.'),
    (partial ? optional(body('startDate')) : body('startDate')).isISO8601({ strict: true }).withMessage('Start date must be a valid date.').bail().toDate(),
    optional(body('endDate')).isISO8601({ strict: true }).withMessage('End date must be a valid date.').bail().toDate(),
    optional(body('description')).trim().isLength({ max: 3000 }).withMessage('Description must be at most 3000 characters.'),
    optional(body('currentlyStudying')).isBoolean().withMessage('currentlyStudying must be true or false.').toBoolean(),
    body().custom((value, { req }) => Object.keys(req.body || {}).every(key => editableFields.includes(key))).withMessage('One or more education fields are not editable.'),
    body().custom((value, { req }) => req.body.currentlyStudying === true || req.body.currentlyStudying === 'true' || !req.body.startDate || !req.body.endDate || new Date(req.body.endDate) >= new Date(req.body.startDate)).withMessage('End date cannot be before start date.'),
  ]
}
function mapInput(body) {
  const result = Object.fromEntries(editableFields.filter(key => body[key] !== undefined).map(key => [key, body[key]]))
  if (body.currentlyStudying === true) result.endDate = null
  if (body.endDate === '' || body.endDate === undefined && body.currentlyStudying === true) result.endDate = null
  return result
}

module.exports = makeRecordRoutes({ Model: Education, resource: 'education', singular: 'education', sort: { startDate: -1, createdAt: -1 }, fields: editableFields, validateCreate: fields(false), validateUpdate: fields(true), mapInput })
