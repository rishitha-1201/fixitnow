const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const { validationResult } = require('express-validator');

// Create a review
exports.createReview = async (req, res) => {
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

    const { bookingId, rating, comment, recommend } = req.body;

        // Verify booking exists and belongs to user
        const booking = await Booking.findById(bookingId)
            .populate('service', 'title _id');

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

        if (booking.status !== 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Can only review completed bookings'
            });
        }

        // Check if review already exists
        const existingReview = await Review.findOne({ booking: bookingId });
        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'Review already exists for this booking'
            });
        }

        // Create review
        const review = new Review({
            booking: bookingId,
            customer: req.user._id,
            service: booking.service._id,
            provider: booking.provider,
            rating: {
                overall: rating,
                quality: rating,
                timeliness: rating,
                communication: rating,
                value: rating
            },
            review: {
                comment
            },
            wouldRecommend: recommend || false
        });

        await review.save();
        await review.populate([
            { path: 'customer', select: 'firstName lastName' },
            { path: 'service', select: 'title' }
        ]);

        // Update service rating
        await this.updateServiceRating(booking.service._id);

        res.status(201).json({
            success: true,
            message: 'Review submitted successfully',
            review
        });

    } catch (error) {
        console.error('Create review error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating review'
        });
    }
};

// Get all reviews
exports.getReviews = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const reviews = await Review.find({ isVerified: true })
            .populate([
                { path: 'customer', select: 'firstName lastName' },
                { path: 'service', select: 'title category' },
                { path: 'provider', select: 'firstName lastName name fullName email' }
            ])
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Review.countDocuments({ isVerified: true });

        res.json({
            success: true,
            reviews,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total
            }
        });

    } catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching reviews'
        });
    }
};

// Get user's reviews
exports.getUserReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ customer: req.user._id })
            .populate({ path: 'service', select: 'title' })
            .populate({ path: 'provider', select: 'firstName lastName name fullName email' })
            .sort({ createdAt: -1 });

        // Debug: log provider fields for each review
        reviews.forEach((review, idx) => {
            if (review.provider) {
                console.log(`Review[${idx}] provider:`, {
                    id: review.provider._id,
                    firstName: review.provider.firstName,
                    lastName: review.provider.lastName,
                    name: review.provider.name,
                    fullName: review.provider.fullName,
                    email: review.provider.email
                });
            } else {
                console.log(`Review[${idx}] provider: null/undefined`);
            }
        });

        res.json({
            success: true,
            reviews
        });

    } catch (error) {
        console.error('Get user reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching user reviews'
        });
    }
};

// Get reviews for a service
exports.getServiceReviews = async (req, res) => {
    try {
        const serviceId = req.params.serviceId;
        
        const reviews = await Review.find({ 
            service: serviceId, 
            isVerified: true 
        })
        .populate('customer', 'firstName lastName')
        .sort({ createdAt: -1 });

        // Calculate average rating
        const avgRating = reviews.length > 0 
            ? reviews.reduce((sum, review) => sum + review.rating.overall, 0) / reviews.length
            : 0;

        res.json({
            success: true,
            reviews,
            statistics: {
                total: reviews.length,
                averageRating: Math.round(avgRating * 10) / 10,
                recommendationRate: reviews.length > 0 
                    ? (reviews.filter(r => r.wouldRecommend).length / reviews.length) * 100
                    : 0
            }
        });

    } catch (error) {
        console.error('Get service reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching service reviews'
        });
    }
};

// Helper function to update service rating
exports.updateServiceRating = async (serviceId) => {
    try {
        const reviews = await Review.find({ service: serviceId, isVerified: true });
        
        if (reviews.length > 0) {
            const totalRating = reviews.reduce((sum, review) => sum + review.rating.overall, 0);
            const averageRating = totalRating / reviews.length;
            
            await Service.findByIdAndUpdate(serviceId, {
                rating: Math.round(averageRating * 10) / 10,
                reviewCount: reviews.length
            });
        }
    } catch (error) {
        console.error('Update service rating error:', error);
    }
};