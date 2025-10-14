const User = require('../models/User');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// @desc    Get user dashboard data
// @route   GET /api/users/dashboard
// @access  Private (User)
const getUserDashboard = async (req, res) => {
    try {
        const userId = req.user.id;

        // Get recent bookings
        const recentBookings = await Booking.find({ customer: userId })
            .populate('service', 'name category images')
            .populate('provider', 'firstName lastName profileImage')
            .sort('-createdAt')
            .limit(5);

        // Get booking statistics
        const bookingStats = await Booking.aggregate([
            { $match: { customer: userId } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Calculate total bookings from all statuses
        let totalBookings = 0;
        bookingStats.forEach(stat => {
            totalBookings += stat.count;
        });

        // Get total spent
        const totalSpent = await Booking.aggregate([
            { 
                $match: { 
                    customer: userId,
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$pricing.totalAmount' }
                }
            }
        ]);

        // Get pending reviews
        const pendingReviews = await Booking.find({
            customer: userId,
            status: 'completed'
        }).populate('service', 'name');

        const completedBookingIds = pendingReviews.map(booking => booking._id);
        const existingReviews = await Review.find({
            booking: { $in: completedBookingIds }
        }).select('booking');

        const reviewedBookingIds = existingReviews.map(review => review.booking.toString());
        const bookingsNeedingReviews = pendingReviews.filter(
            booking => !reviewedBookingIds.includes(booking._id.toString())
        );

        res.status(200).json({
            success: true,
            data: {
                user: {
                    id: req.user._id,
                    firstName: req.user.firstName,
                    lastName: req.user.lastName,
                    email: req.user.email,
                    profileImage: req.user.profileImage
                },
                recentBookings,
                stats: {
                    totalBookings: totalBookings,
                    totalSpent: totalSpent.length > 0 ? totalSpent[0].total : 0,
                    bookingsByStatus: bookingStats,
                    pendingReviews: bookingsNeedingReviews.length
                }
            }
        });

    } catch (error) {
        console.error('Get user dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching dashboard data'
        });
    }
};

// @desc    Get user bookings
// @route   GET /api/users/bookings
// @access  Private (User)
const getUserBookings = async (req, res) => {
    try {
        console.log('📋 getUserBookings called for user:', req.user.id);
        console.log('👤 User email:', req.user.email);
        const { page = 1, limit = 10, status } = req.query;
        
        // Check if there are any bookings for this customer ID
        const bookingCount = await Booking.countDocuments({ customer: req.user.id });
        console.log('📊 Total bookings for this customer ID:', bookingCount);
        
        let query = { customer: req.user.id };
        if (status && status !== 'all') {
            query.status = status;
        }

        const bookings = await Booking.find(query)
            .populate('service', 'name category images basePrice')
            .populate('provider', 'firstName lastName profileImage phone')
            .sort('-createdAt')
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Booking.countDocuments(query);
        
        console.log('✅ Found', bookings.length, 'bookings for user');

        res.status(200).json({
            success: true,
            count: bookings.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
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

// @desc    Get single booking
// @route   GET /api/users/bookings/:id
// @access  Private (User)
const getUserBooking = async (req, res) => {
    try {
        const booking = await Booking.findOne({
            _id: req.params.id,
            customer: req.user.id
        }).populate([
            { path: 'service', select: 'name category description images basePrice' },
            { path: 'provider', select: 'firstName lastName profileImage phone email' }
        ]);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        res.status(200).json({
            success: true,
            booking
        });

    } catch (error) {
        console.error('Get user booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching booking'
        });
    }
};

// @desc    Cancel booking
// @route   PUT /api/users/bookings/:id/cancel
// @access  Private (User)
const cancelBooking = async (req, res) => {
    try {
        const { reason } = req.body;

        const booking = await Booking.findOne({
            _id: req.params.id,
            customer: req.user.id
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        if (!['pending', 'confirmed'].includes(booking.status)) {
            return res.status(400).json({
                success: false,
                message: 'Cannot cancel booking in current status'
            });
        }

        booking.status = 'cancelled';
        booking.cancellationReason = {
            reason: reason || 'Cancelled by customer',
            cancelledBy: req.user.id,
            timestamp: new Date()
        };

        await booking.save();

        res.status(200).json({
            success: true,
            message: 'Booking cancelled successfully',
            booking
        });

    } catch (error) {
        console.error('Cancel booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error cancelling booking'
        });
    }
};

// @desc    Submit review
// @route   POST /api/users/bookings/:id/review
// @access  Private (User)
const submitReview = async (req, res) => {
    try {
        const { rating, review, wouldRecommend } = req.body;

        // Check if booking exists and belongs to user
        const booking = await Booking.findOne({
            _id: req.params.id,
            customer: req.user.id,
            status: 'completed'
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Completed booking not found'
            });
        }

        // Check if review already exists
        const existingReview = await Review.findOne({ booking: booking._id });
        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'Review already submitted for this booking'
            });
        }

        // Create review
        const newReview = await Review.create({
            booking: booking._id,
            customer: req.user.id,
            provider: booking.provider,
            service: booking.service,
            rating,
            review,
            wouldRecommend
        });

        await newReview.populate([
            { path: 'customer', select: 'firstName lastName profileImage' },
            { path: 'service', select: 'name category' }
        ]);

        res.status(201).json({
            success: true,
            message: 'Review submitted successfully',
            review: newReview
        });

    } catch (error) {
        console.error('Submit review error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error submitting review'
        });
    }
};

// @desc    Get user profile
// @route   GET /api/user/profile
// @access  Private (User)
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        
        res.json({
            success: true,
            user
        });

    } catch (error) {
        console.error('Get user profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching profile'
        });
    }
};

// @desc    Update user profile
// @route   PUT /api/user/profile
// @access  Private (User)
const updateUserProfile = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            phone,
            address,
            bio,
            newPassword,
            confirmPassword
        } = req.body;

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update basic fields
        if (firstName) user.firstName = firstName;
        if (lastName) user.lastName = lastName;
        if (email) user.email = email;
        if (phone) user.phone = phone;
        if (address) user.address = address;
        if (bio) user.bio = bio;

        // Update password if provided
        if (newPassword) {
            if (newPassword !== confirmPassword) {
                return res.status(400).json({
                    success: false,
                    message: 'Passwords do not match'
                });
            }

            // Hash new password
            const bcrypt = require('bcryptjs');
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
        }

        await user.save();

        // Return user without password
        const updatedUser = await User.findById(user._id).select('-password');

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: updatedUser
        });

    } catch (error) {
        console.error('Update user profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating profile'
        });
    }
};

module.exports = {
    getUserDashboard,
    getUserBookings,
    getUserBooking,
    cancelBooking,
    submitReview,
    getUserProfile,
    updateUserProfile
};