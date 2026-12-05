const express = require('express')
const mongoose = require('mongoose')

const router = express.Router()
router.get('/', (req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  const healthy = database === 'connected'
  res.status(healthy ? 200 : 503).json({ success: healthy, service: 'portfolio-hub-api', status: healthy ? 'ok' : 'degraded', database, timestamp: new Date().toISOString() })
})

module.exports = router
