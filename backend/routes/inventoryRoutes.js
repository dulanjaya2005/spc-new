const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { validateInventoryItem } = require('../middleware/validators');
const router = express.Router();
const { index, show, create, update, remove } = require('../controllers/InventoryController');

router.get('/', authMiddleware, index); 
router.get('/show/:id', authMiddleware, show); 
router.get('/:id', authMiddleware, show);
router.post('/create', authMiddleware, validateInventoryItem, create);
router.put('/update/:id', authMiddleware, validateInventoryItem, update);
router.put('/:id', authMiddleware, validateInventoryItem, update);
router.delete('/remove/:id', authMiddleware, remove);
router.delete('/:id', authMiddleware, remove);

module.exports = router;