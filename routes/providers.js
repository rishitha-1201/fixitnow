const express = require('express');
const { body } = require('express-validator');
const {
    getProviderDashboard,
    getProviderServices,
    createService,
    updateService,
    deleteService,
    getProviderBookings,
    updateBookingStatus,
    getProviderReviews,
    getProviderEarnings,
    getProviderProfile,
    updateProviderProfile
} = require('../controllers/providerController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation for service creation/update
const serviceValidation = [
    body('name')
        .notEmpty()
        .isLength({ max: 100 })
        .withMessage('Service name is required and must be under 100 characters'),
    body('description')
        .notEmpty()
        .isLength({ max: 500 })
        .withMessage('Service description is required and must be under 500 characters'),
    body('category')
        .isIn([
            'plumbing', 'electrical', 'appliance-repair', 'carpentry',
            'painting', 'cleaning', 'gardening', 'pest-control',
            'ac-repair', 'home-security', 'other'
        ])
        .withMessage('Please select a valid category'),
    body('basePrice')
        .isFloat({ min: 0 })
        .withMessage('Base price must be a positive number'),
    body('duration')
        .isInt({ min: 15 })
        .withMessage('Duration must be at least 15 minutes')
];

// Validation for booking status update
const statusUpdateValidation = [
    body('status')
        .isIn(['pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'rejected'])
        .withMessage('Please provide a valid status')
];

// All routes require authentication and provider role
router.use(protect);
router.use(authorize('provider'));

// Routes
router.get('/dashboard', getProviderDashboard);
router.get('/earnings', getProviderEarnings);
router.get('/profile', getProviderProfile);
router.put('/profile', updateProviderProfile);
router.get('/services', getProviderServices);
router.post('/services', serviceValidation, createService);
router.put('/services/:id', serviceValidation, updateService);
router.delete('/services/:id', deleteService);
router.get('/bookings', getProviderBookings);
router.put('/bookings/:id/status', statusUpdateValidation, updateBookingStatus);
router.put('/bookings/:id/complete', updateBookingStatus);
router.get('/reviews', getProviderReviews);

module.exports = router;