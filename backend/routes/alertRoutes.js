const express = require('express');
const router = express.Router();
const {
  getNearExpiryAlerts,
  getExpiredStock,
  getLowStockAlerts
} = require('../controllers/AlertController');

router.get('/near-expiry', getNearExpiryAlerts);
router.get('/expired', getExpiredStock);
router.get('/low-stock', getLowStockAlerts);

module.exports = router;
