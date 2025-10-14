const express = require('express');
const { body } = require('express-validator');
const {
    getAdminDashboard,
    getAllUsers,
    getUser,
    updateUserStatus,
    getAllServices,
    getAllBookings,
    getAnalytics
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation for user status update
const statusUpdateValidation = [
    body('isActive')
        .isBoolean()
        .withMessage('Status must be true or false')
];

// All routes require authentication and admin role
router.use(protect);
router.use(authorize('admin'));

// Routes
router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.get('/users/:id', getUser);
router.put('/users/:id/status', statusUpdateValidation, updateUserStatus);
router.get('/services', getAllServices);
router.get('/bookings', getAllBookings);
router.get('/analytics', getAnalytics);

module.exports = router;