const express = require('express');
const { body } = require('express-validator');
const {
    createBooking,
    getUserBookings,
    getBooking,
    cancelBooking,
    updateBooking,
    updateBookingStatus
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation for booking creation
const bookingValidation = [
    body('serviceId')
        .notEmpty()
        .withMessage('Service ID is required'),
    body('preferredDate')
        .notEmpty()
        .isDate()
        .withMessage('Please provide a valid date'),
    body('preferredTime')
        .notEmpty()
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Please provide time in HH:MM format'),
    body('address')
        .notEmpty()
        .isLength({ max: 500 })
        .withMessage('Address is required and must be under 500 characters'),
    body('description')
        .notEmpty()
        .isLength({ max: 1000 })
        .withMessage('Description is required and must be under 1000 characters'),
    body('estimatedPrice')
        .isNumeric()
        .withMessage('Estimated price must be a valid number')
        .custom((value) => {
            if (parseFloat(value) < 0) {
                throw new Error('Estimated price must be a positive number');
            }
            return true;
        }),
    body('paymentMethod')
        .isIn(['card', 'paypal', 'cash', 'bank'])
        .withMessage('Invalid payment method')
];

// All routes require authentication
router.use(protect);

// Routes
router.post('/', authorize('user'), bookingValidation, createBooking);
router.get('/', authorize('user'), getUserBookings);
router.get('/:id', getBooking);
router.patch('/:id/cancel', authorize('user'), cancelBooking);
router.put('/:id', authorize('user'), updateBooking);

// Status management routes
router.patch('/:id/status', updateBookingStatus);


module.exports = router;