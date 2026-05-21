const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const {
  packBulkProduct,
  createPackagingMaterial,
  getPackagingMaterials,
  getPackagingJobs
} = require('../controllers/PackagingController');

router.post('/pack', authMiddleware, packBulkProduct);
router.post('/material', authMiddleware, createPackagingMaterial);
router.get('/materials', authMiddleware, getPackagingMaterials);
router.get('/jobs', authMiddleware, getPackagingJobs);

module.exports = router;
