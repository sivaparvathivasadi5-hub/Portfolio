const { body } = require('express-validator')
const Experience = require('../models/Experience')
const makeRecordRoutes = require('./ownedRecordRoutes')

const employmentTypes = ['full-time', 'part-time', 'contract', 'internship', 'freelance', 'temporary', 'other']
const editableFields = ['organization', 'role', 'employmentType', 'startDate', 'endDate', 'description', 'currentlyWorking']
const fields = (partial = false) => {
  const optional = chain => chain.optional({ values: 'falsy' })
  return [
    (partial ? body('organization').optional({ values: 'falsy' }) : body('organization')).trim().isLength({ min: 2, max: 180 }).withMessage('Organization must be 2–180 characters.'),
    (partial ? body('role').optional({ values: 'falsy' }) : body('role')).trim().isLength({ min: 2, max: 160 }).withMessage('Job role must be 2–160 characters.'),
    optional(body('employmentType')).isIn(employmentTypes).withMessage('Choose a supported employment type.'),
    (partial ? optional(body('startDate')) : body('startDate')).isISO8601({ strict: true }).withMessage('Start date must be a valid date.').bail().toDate(),
    optional(body('endDate')).isISO8601({ strict: true }).withMessage('End date must be a valid date.').bail().toDate(),
    optional(body('description')).trim().isLength({ max: 4000 }).withMessage('Description must be at most 4000 characters.'),
    optional(body('currentlyWorking')).isBoolean().withMessage('currentlyWorking must be true or false.').toBoolean(),
    body().custom((value, { req }) => Object.keys(req.body || {}).every(key => editableFields.includes(key))).withMessage('One or more experience fields are not editable.'),
    body().custom((value, { req }) => req.body.currentlyWorking === true || req.body.currentlyWorking === 'true' || !req.body.startDate || !req.body.endDate || new Date(req.body.endDate) >= new Date(req.body.startDate)).withMessage('End date cannot be before start date.'),
  ]
}
function mapInput(body) {
  const result = Object.fromEntries(editableFields.filter(key => body[key] !== undefined).map(key => [key, body[key]]))
  if (body.currentlyWorking === true) result.endDate = null
  if (body.endDate === '' || body.endDate === undefined && body.currentlyWorking === true) result.endDate = null
  return result
}

module.exports = makeRecordRoutes({ Model: Experience, resource: 'experiences', singular: 'experience', sort: { startDate: -1, createdAt: -1 }, fields: editableFields, validateCreate: fields(false), validateUpdate: fields(true), mapInput })
