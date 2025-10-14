const express = require('express');
const { body } = require('express-validator');
const {
    processPayment,
    getPaymentMethods,
    addPaymentMethod,
    removePaymentMethod
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation for payment processing
const paymentValidation = [
    body('bookingId')
        .notEmpty()
        .withMessage('Booking ID is required'),
    body('method')
        .isIn(['card', 'paypal', 'cash', 'bank'])
        .withMessage('Invalid payment method'),
    body('amount')
        .isFloat({ min: 0 })
        .withMessage('Amount must be a positive number')
];

// Card validation (when method is card)
const cardValidation = [
    body('card.number')
        .optional()
        .isLength({ min: 13, max: 19 })
        .withMessage('Card number must be between 13-19 digits'),
    body('card.expiryDate')
        .optional()
        .matches(/^(0[1-9]|1[0-2])\/\d{2}$/)
        .withMessage('Expiry date must be in MM/YY format'),
    body('card.cvv')
        .optional()
        .isLength({ min: 3, max: 4 })
        .withMessage('CVV must be 3-4 digits'),
    body('card.holderName')
        .optional()
        .notEmpty()
        .withMessage('Cardholder name is required')
];

// All routes require authentication
router.use(protect);
router.use(authorize('user'));

// Routes
router.post('/process', paymentValidation, cardValidation, processPayment);
router.get('/methods', getPaymentMethods);
router.post('/methods', addPaymentMethod);
router.delete('/methods/:id', removePaymentMethod);

module.exports = router;