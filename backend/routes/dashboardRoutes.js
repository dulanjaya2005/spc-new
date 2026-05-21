const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const { dashboard, addCashierOpenBalance, getTodayCashierOpenBalance } = require('../controllers/DashboardController');

router.get('/', authMiddleware, dashboard);
router.get('/stats', authMiddleware, dashboard);
router.post('/add-cashier-open-balance', authMiddleware, addCashierOpenBalance);
router.get('/get-today-cashier-open-balance', authMiddleware, getTodayCashierOpenBalance);
// router.get('/low-stock-items', authMiddleware, lowStockItems);
// router.get('/pending-orders', authMiddleware, pendingOrders);

module.exports = router;