function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`)
  error.statusCode = 404
  next(error)
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'field'
    return res.status(409).json({ success: false, error: { code: 'DUPLICATE_VALUE', message: `A user with this ${field} already exists.`, field } })
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted data.', details: Object.values(error.errors).map(item => ({ field: item.path, message: item.message })) } })
  }
  const status = Number(error.statusCode || error.status) || 500
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message || 'Internal server error'
  if (status >= 500) console.error(error)
  res.status(status).json({ success: false, error: { message, ...(process.env.NODE_ENV !== 'production' && { stack: error.stack }) } })
}

module.exports = { notFoundHandler, errorHandler }
