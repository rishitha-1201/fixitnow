const express = require('express');
const { body } = require('express-validator');
const {
    getServices,
    getService,
    bookService,
    getCategories,
    getAvailableServices
} = require('../controllers/serviceController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation for booking
const bookingValidation = [
    body('scheduledDate')
        .isISO8601()
        .withMessage('Please provide a valid date'),
    body('scheduledTime')
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Please provide time in HH:MM format'),
    body('address.street')
        .notEmpty()
        .withMessage('Street address is required'),
    body('address.city')
        .notEmpty()
        .withMessage('City is required'),
    body('address.state')
        .notEmpty()
        .withMessage('State is required'),
    body('address.zipCode')
        .notEmpty()
        .withMessage('Zip code is required'),
    body('problem.title')
        .notEmpty()
        .isLength({ max: 100 })
        .withMessage('Problem title is required and must be under 100 characters'),
    body('problem.description')
        .notEmpty()
        .isLength({ max: 1000 })
        .withMessage('Problem description is required and must be under 1000 characters')
];

// Routes
router.get('/categories', getCategories);
router.get('/available', protect, authorize('user'), getAvailableServices);
router.get('/', getServices);
router.get('/:id', getService);
router.post('/:id/book', protect, authorize('user'), bookingValidation, bookService);

module.exports = router;