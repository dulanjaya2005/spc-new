const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const { index, show, create } = require('../controllers/UserController');

router.get('/', authMiddleware, index); 
router.get('/show', authMiddleware, show); 
router.post('/create', authMiddleware, create);

module.exports = router;