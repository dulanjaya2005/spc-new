const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const { summary } = require('../controllers/ReportsController');

router.post('/summary', authMiddleware, summary);

module.exports = router;