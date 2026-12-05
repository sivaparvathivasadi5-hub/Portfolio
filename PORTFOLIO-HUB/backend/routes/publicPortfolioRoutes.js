const express = require('express')
const controller = require('../controllers/publicPortfolioController')

const router = express.Router()
router.get('/', controller.searchPublicPortfolios)
router.get('/:username', controller.getPublicPortfolio)

module.exports = router
