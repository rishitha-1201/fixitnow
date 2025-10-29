const express = require('express');
const { body } = require('express-validator');
const {
    getUserDashboard,
    getUserBookings,
    getUserBooking,
    cancelBooking,
    submitReview,
    getUserProfile,
    updateUserProfile,
    trackService
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation for review submission
const reviewValidation = [
    body('rating.overall')
        .isFloat({ min: 1, max: 5 })
        .withMessage('Overall rating must be between 1 and 5'),
    body('review.comment')
        .notEmpty()
        .isLength({ max: 1000 })
        .withMessage('Review comment is required and must be under 1000 characters'),
    body('wouldRecommend')
        .optional()
        .isBoolean()
        .withMessage('Would recommend must be true or false')
];

// All routes require authentication and user role
router.use(protect);
router.use(authorize('user'));

// Routes
router.get('/dashboard', getUserDashboard);
router.get('/:id/bookings', getUserBookings);
router.get('/:id/bookings', require('../controllers/userController').getUserBookings);
router.get('/bookings/:id', getUserBooking);
router.get('/bookings/:id/track', trackService);
// TEMP DEBUG ENDPOINT
// router.get('/debug/user-bookings', requireAuth, debugUserBookings); // Disabled: requireAuth not defined
router.put('/bookings/:id/cancel', cancelBooking);
router.post('/bookings/:id/review', reviewValidation, submitReview);
router.get('/profile', getUserProfile);
router.put('/profile', updateUserProfile);
router.delete('/profile', require('../controllers/userController').deleteUserAccount);

module.exports = router;