const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// Create a new booking
exports.createBooking = async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const {
            serviceId,
            preferredDate,
            preferredTime,
            address,
            description,
            estimatedPrice,
            paymentMethod,
            cardNumber,
            expiryDate,
            cvv,
            cardholderName
        } = req.body;

        console.log('📝 Booking request data:', {
            serviceId,
            preferredDate,
            preferredTime,
            address,
            description,
            estimatedPrice,
            paymentMethod,
            user: req.user ? req.user._id : 'No user'
        });

        // Verify service exists
        const service = await Service.findById(serviceId).populate('provider');
        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        // Don't assign provider automatically - let providers accept requests manually
        let providerId = null;

        // Parse address - if it's a string, convert to object structure
        let addressObj;
        if (typeof address === 'string') {
            // Split address string into components (simple parsing)
            const addressParts = address.split(',').map(part => part.trim()).filter(part => part.length > 0);
            
            addressObj = {
                street: addressParts[0] || address || 'No street provided',
                city: addressParts[1] || addressParts[0] || 'Unknown City',
                state: addressParts[2] || 'Unknown State', 
                zipCode: addressParts[3] || '00000'
            };
        } else if (typeof address === 'object' && address !== null) {
            addressObj = {
                street: address.street || 'No street provided',
                city: address.city || 'Unknown City',
                state: address.state || 'Unknown State',
                zipCode: address.zipCode || '00000'
            };
        } else {
            addressObj = {
                street: 'No address provided',
                city: 'Unknown City',
                state: 'Unknown State',
                zipCode: '00000'
            };
        }

        // Validate and parse date
        const parsedDate = new Date(preferredDate);
        if (isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: 'Invalid preferred date format'
            });
        }

        // Create booking with proper schema mapping
        const bookingData = {
            customer: req.user._id,
            service: serviceId,
            provider: providerId, // Use the determined provider ID
            scheduledDate: parsedDate, // Map preferredDate to scheduledDate
            scheduledTime: preferredTime, // Map preferredTime to scheduledTime
            address: addressObj, // Use parsed address object
            problem: {
                title: service?.name || service?.title || 'Service Request', // Use service name or title
                description: description || 'No description provided' // Map description to problem.description
            },
            pricing: {
                baseAmount: parseFloat(estimatedPrice) || 0,
                totalAmount: parseFloat(estimatedPrice) || 0,
                paymentMethod: paymentMethod || 'cash' // Map to pricing.paymentMethod
            },
            status: 'pending'
        };

        console.log('🔧 Creating booking with data:', JSON.stringify(bookingData, null, 2));
        
        // Validate required fields before creating
        if (!bookingData.customer) {
            throw new Error('Customer ID is required');
        }
        if (!bookingData.service) {
            throw new Error('Service ID is required');
        }
        // Provider is optional - will be assigned when provider accepts the request
        if (!bookingData.scheduledDate || isNaN(bookingData.scheduledDate.getTime())) {
            throw new Error('Valid scheduled date is required');
        }
        if (!bookingData.scheduledTime) {
            throw new Error('Scheduled time is required');
        }
        if (!bookingData.problem?.title || !bookingData.problem?.description) {
            throw new Error('Problem title and description are required');
        }
        if (!bookingData.address?.street || !bookingData.address?.city) {
            throw new Error('Complete address is required');
        }
        if (bookingData.pricing?.baseAmount < 0 || bookingData.pricing?.totalAmount < 0) {
            throw new Error('Price cannot be negative');
        }
        
        const booking = new Booking(bookingData);

        await booking.save();
        await booking.populate([
            { path: 'service', select: 'title category' },
            { path: 'provider', select: 'firstName lastName email phone' },
            { path: 'customer', select: 'firstName lastName email' }
        ]);

        res.status(201).json({
            success: true,
            message: 'Booking created successfully',
            booking
        });

    } catch (error) {
        console.error('Create booking error:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        
        // If it's a validation error, provide more details
        if (error.name === 'ValidationError') {
            const validationErrors = Object.values(error.errors).map(err => ({
                field: err.path,
                message: err.message
            }));
            
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: validationErrors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Server error creating booking',
            error: process.env.NODE_ENV === 'development' ? {
                message: error.message,
                stack: error.stack,
                name: error.name
            } : undefined,
            details: process.env.NODE_ENV === 'development' ? 'Check server logs for more information' : undefined
        });
    }
};

// Get user's bookings
exports.getUserBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ customer: req.user._id })
            .populate([
                { path: 'service', select: 'title category price' },
                { path: 'provider', select: 'firstName lastName email phone' }
            ])
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            bookings
        });

    } catch (error) {
        console.error('Get user bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching bookings'
        });
    }
};

// Get single booking
exports.getBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate([
                { path: 'service', select: 'title category price description' },
                { path: 'provider', select: 'firstName lastName email phone' },
                { path: 'customer', select: 'firstName lastName email phone' }
            ]);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Check if user has access to this booking
        if (booking.customer._id.toString() !== req.user._id.toString() && 
            booking.provider._id.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        res.json({
            success: true,
            booking
        });

    } catch (error) {
        console.error('Get booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching booking'
        });
    }
};

// Cancel booking
exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Check if user owns this booking
        if (booking.customer.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Check if booking can be cancelled
        if (booking.status === 'completed' || booking.status === 'cancelled') {
            return res.status(400).json({
                success: false,
                message: 'Cannot cancel this booking'
            });
        }

        booking.status = 'cancelled';
        booking.cancelledAt = new Date();
        await booking.save();

        res.json({
            success: true,
            message: 'Booking cancelled successfully'
        });

    } catch (error) {
        console.error('Cancel booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error cancelling booking'
        });
    }
};

// Update booking
exports.updateBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Check if user owns this booking
        if (booking.customer.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Update allowed fields
        const allowedUpdates = ['preferredDate', 'preferredTime', 'address', 'description'];
        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                booking[field] = req.body[field];
            }
        });

        await booking.save();
        await booking.populate([
            { path: 'service', select: 'title category' },
            { path: 'provider', select: 'firstName lastName email phone' }
        ]);

        res.json({
            success: true,
            message: 'Booking updated successfully',
            booking
        });

    } catch (error) {
        console.error('Update booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating booking'
        });
    }
};

// Update booking status (for providers/admins)
exports.updateBookingStatus = async (req, res) => {
    try {
        const { status, note } = req.body;
        const { id } = req.params;

        console.log('📝 Updating booking status:', { id, status, note });

        const booking = await Booking.findById(id);
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Validate status
        const validStatuses = ['pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'rejected'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        // Only allow certain transitions
        const allowedTransitions = {
            'pending': ['confirmed', 'rejected', 'cancelled'],
            'confirmed': ['ongoing', 'cancelled'],
            'ongoing': ['completed', 'cancelled'],
            'completed': [],
            'cancelled': [],
            'rejected': []
        };

        if (!allowedTransitions[booking.status].includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change status from ${booking.status} to ${status}`
            });
        }

        // Update status
        booking.status = status;
        
        // Add to timeline with note
        booking.timeline.push({
            status: status,
            timestamp: new Date(),
            note: note || `Status changed to ${status}`
        });

        await booking.save();
        await booking.populate([
            { path: 'service', select: 'title category' },
            { path: 'provider', select: 'firstName lastName email phone' },
            { path: 'customer', select: 'firstName lastName email' }
        ]);

        console.log('✅ Booking status updated successfully');

        res.json({
            success: true,
            message: `Booking status updated to ${status}`,
            booking
        });

    } catch (error) {
        console.error('Update booking status error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating booking status'
        });
    }
};

