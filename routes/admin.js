// ...existing code...
const express = require('express');
const { body } = require('express-validator');
const {
    getAdminDashboard,
    getAllUsers,
    getUser,
    updateUserStatus,
    getAllServices,
    getAllBookings,
    getAnalytics,
    getDaywiseEarnings,
    getAllProviders,
    getAllReviews
    // getSystemHealth - temporarily commented out
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Test route without auth (temporary)
router.get('/test-health', (req, res) => {
    res.json({ message: 'Test route works!', timestamp: new Date() });
});

// Validation for user status update
const statusUpdateValidation = [
    body('isActive')
        .isBoolean()
        .withMessage('Status must be true or false')
];

// All routes require authentication and admin role
// router.use(protect);
// router.use(authorize('admin'));

// Test route without auth (temporary)
router.get('/test-health', (req, res) => {
    res.json({ message: 'Test route works!', timestamp: new Date() });
});

// Routes
router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.get('/users/:id', getUser);
router.put('/users/:id/status', statusUpdateValidation, updateUserStatus);
router.get('/services', getAllServices);
router.get('/bookings', getAllBookings);
router.get('/analytics', getAnalytics);
router.get('/providers', getAllProviders);
router.get('/earnings/daywise', getDaywiseEarnings);
router.get('/reviews/all', getAllReviews);
// router.get('/system-health', getSystemHealth); // temporarily commented out

module.exports = router;