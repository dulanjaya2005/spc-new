const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const { index, show, create, update, remove } = require('../controllers/ExpensesController');

router.get('/', authMiddleware, index); 
router.get('/show/:id', authMiddleware, show); 
router.post('/create', authMiddleware, create);
router.put('/update/:id', authMiddleware, update);
router.delete('/remove/:id', authMiddleware, remove);

module.exports = router;