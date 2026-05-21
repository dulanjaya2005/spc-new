const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const {
  createBatch,
  completeBatch,
  cancelBatch,
  getAllBatches,
  getBatchById
} = require('../controllers/MixerController');

router.post('/create-batch', authMiddleware, createBatch);
router.put('/complete-batch/:id', authMiddleware, completeBatch);
router.put('/cancel-batch/:id', authMiddleware, cancelBatch);
router.get('/batches', authMiddleware, getAllBatches);
router.get('/batches/:id', authMiddleware, getBatchById);

module.exports = router;
