const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const { index, show, create, returnSale, markAsPaid } = require('../controllers/SalesController');

// Mount authMiddleware globally for all routes in this router
router.use(authMiddleware);

router.get('/', index); 
router.get('/show/:id', show); 
router.post('/create', create);
router.post('/return/:sale_id', returnSale);
router.post('/mark-as-paid/:sale_id', markAsPaid);
// router.put('/update/:id', update);
// router.delete('/remove/:id', remove);

module.exports = router;