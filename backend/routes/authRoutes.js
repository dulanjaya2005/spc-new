const express = require('express');
const {
    login,
    register,
    getStaff,
    updateStaff,
    deleteStaff
} = require('../controllers/AuthController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { validateLogin, validateRegister } = require('../middleware/validators');

const router = express.Router();

// Public Routes
router.post('/login', validateLogin, login);

// Admin-Only Staff Management Routes
router.post('/register', authMiddleware, roleMiddleware(['admin']), validateRegister, register);
router.get('/staff', authMiddleware, roleMiddleware(['admin']), getStaff);
router.put('/staff/:id', authMiddleware, roleMiddleware(['admin']), updateStaff);
router.delete('/staff/:id', authMiddleware, roleMiddleware(['admin']), deleteStaff);

module.exports = router;