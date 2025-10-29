const express = require('express');
const { body } = require('express-validator');
const {
    createReview,
    getReviews,
    getUserReviews,
    getServiceReviews
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation for review creation
const reviewValidation = [
    body('bookingId')
        .notEmpty()
        .withMessage('Booking ID is required'),
    body('rating')
        .isInt({ min: 1, max: 5 })
        .withMessage('Rating must be between 1 and 5'),
        body('title')
            .optional()
            .isLength({ max: 100 })
            .withMessage('Review title must be under 100 characters'),
    body('comment')
        .notEmpty()
        .isLength({ max: 1000 })
        .withMessage('Review comment is required and must be under 1000 characters'),
    body('recommend')
        .optional()
        .isBoolean()
        .withMessage('Recommend must be true or false')
];

// All routes require authentication
router.use(protect);

// Routes
router.post('/', authorize('user'), reviewValidation, createReview);
router.get('/user', authorize('user'), getUserReviews);
router.get('/service/:serviceId', getServiceReviews);
router.get('/', getReviews);

module.exports = router;