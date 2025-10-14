const { validationResult } = require('express-validator');

// Mock payment processing - In production, integrate with real payment providers
const mockPaymentProviders = {
    card: {
        process: async (paymentData) => {
            // Simulate card processing
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Mock success/failure (90% success rate)
            if (Math.random() > 0.1) {
                return {
                    success: true,
                    transactionId: 'txn_' + Date.now(),
                    status: 'completed'
                };
            } else {
                throw new Error('Card payment failed');
            }
        }
    },
    paypal: {
        process: async (paymentData) => {
            // Simulate PayPal redirect URL
            return {
                success: true,
                paypalUrl: `https://paypal.com/checkout?amount=${paymentData.amount}&booking=${paymentData.bookingId}`,
                status: 'pending'
            };
        }
    },
    bank: {
        process: async (paymentData) => {
            // Simulate bank transfer
            return {
                success: true,
                transferDetails: 'Bank transfer details will be sent via email',
                status: 'pending'
            };
        }
    },
    cash: {
        process: async (paymentData) => {
            // Cash payment - no processing needed
            return {
                success: true,
                status: 'pending',
                note: 'Payment will be collected upon service completion'
            };
        }
    }
};

// Process payment
exports.processPayment = async (req, res) => {
    try {
        console.log('💳 Processing payment request:', req.body);
        
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('❌ Validation errors:', errors.array());
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { bookingId, method, amount, card } = req.body;

        console.log('💳 Payment details:', { bookingId, method, amount, hasCard: !!card });

        // Verify booking exists and belongs to user
        const Booking = require('../models/Booking');
        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        if (booking.customer.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Prepare payment data
        const paymentData = {
            bookingId,
            amount,
            method,
            card: method === 'card' ? card : null
        };

        // Process payment based on method
        const provider = mockPaymentProviders[method];
        if (!provider) {
            console.log('❌ Invalid payment method:', method);
            return res.status(400).json({
                success: false,
                message: 'Invalid payment method'
            });
        }

        console.log('💳 Processing with provider:', method);
        const result = await provider.process(paymentData);
        console.log('💳 Provider result:', result);

        // Update booking with payment info
        console.log('💳 Updating booking with payment info...');
        booking.payment = {
            method,
            amount: parseFloat(amount),
            status: result.status,
            transactionId: result.transactionId,
            processedAt: new Date()
        };

        await booking.save();
        console.log('✅ Booking updated with payment info');

        // Prepare response
        const response = {
            success: true,
            message: 'Payment processed successfully',
            payment: {
                status: result.status,
                transactionId: result.transactionId
            }
        };

        if (result.paypalUrl) {
            response.paypalUrl = result.paypalUrl;
        }

        if (result.transferDetails) {
            response.transferDetails = result.transferDetails;
        }

        if (result.note) {
            response.note = result.note;
        }

        res.json(response);

    } catch (error) {
        console.error('Process payment error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Payment processing failed'
        });
    }
};

// Get user's payment methods (mock data)
exports.getPaymentMethods = async (req, res) => {
    try {
        // In production, fetch from user's saved payment methods
        const mockPaymentMethods = [
            {
                id: 'pm_1',
                type: 'card',
                brand: 'visa',
                last4: '4242',
                expiryMonth: 12,
                expiryYear: 2025,
                isDefault: true
            },
            {
                id: 'pm_2',
                type: 'paypal',
                email: req.user.email,
                isDefault: false
            }
        ];

        res.json({
            success: true,
            paymentMethods: mockPaymentMethods
        });

    } catch (error) {
        console.error('Get payment methods error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching payment methods'
        });
    }
};

// Add payment method (mock)
exports.addPaymentMethod = async (req, res) => {
    try {
        const { type, cardDetails, paypalEmail } = req.body;

        // Mock adding payment method
        const newPaymentMethod = {
            id: 'pm_' + Date.now(),
            type,
            ...(type === 'card' && {
                brand: 'visa',
                last4: cardDetails.number.slice(-4),
                expiryMonth: parseInt(cardDetails.expiryDate.split('/')[0]),
                expiryYear: 2000 + parseInt(cardDetails.expiryDate.split('/')[1])
            }),
            ...(type === 'paypal' && {
                email: paypalEmail
            }),
            isDefault: false,
            createdAt: new Date()
        };

        res.status(201).json({
            success: true,
            message: 'Payment method added successfully',
            paymentMethod: newPaymentMethod
        });

    } catch (error) {
        console.error('Add payment method error:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding payment method'
        });
    }
};

// Remove payment method (mock)
exports.removePaymentMethod = async (req, res) => {
    try {
        const { id } = req.params;

        // In production, remove from database
        res.json({
            success: true,
            message: 'Payment method removed successfully'
        });

    } catch (error) {
        console.error('Remove payment method error:', error);
        res.status(500).json({
            success: false,
            message: 'Error removing payment method'
        });
    }
};