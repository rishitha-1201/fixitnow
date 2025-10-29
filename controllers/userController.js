// @desc    Track service (get status/location)
// @route   GET /api/users/bookings/:id/track
// @access  Private (User)
const trackService = async (req, res) => {
    try {
        console.log('[TRACK SERVICE DEBUG] /track endpoint called');
    const bookingId = req.params.id;
    const userId = req.user.id;
    console.log('[TRACK SERVICE DEBUG] bookingId:', bookingId, 'userId:', userId);
        console.log('[TRACK SERVICE DEBUG] bookingId:', bookingId, 'userId:', userId);
        // Ensure userId is an ObjectId for comparison
        const mongoose = require('mongoose');
        let customerId;
        try {
            customerId = new mongoose.Types.ObjectId(userId);
        } catch (e) {
            // fallback to string if not a valid ObjectId
            customerId = userId;
        }
        let booking = await Booking.findOne({
            _id: bookingId,
            customer: customerId
        }).populate('provider', 'firstName lastName profileImage');
        console.log('[TRACK SERVICE DEBUG] Booking found (ObjectId query):', booking ? booking._id : null);
        if (!booking) {
            // Fallback: try matching customer as string
            booking = await Booking.findOne({
                _id: bookingId,
                $expr: { $eq: [ { $toString: "$customer" }, String(userId) ] }
            }).populate('provider', 'firstName lastName profileImage');
            console.log('[TRACK SERVICE DEBUG] Booking found (string fallback):', booking ? booking._id : null);
        }
        if (!booking) {
            // List all bookings for this user for debug
            const allBookings = await Booking.find({ customer: customerId });
            console.log('[TRACK SERVICE DEBUG] All bookings for user:', allBookings.map(b => b._id));
            console.log('[TRACK SERVICE DEBUG] Returning 404 for bookingId:', bookingId);
            return res.status(404).json({
                success: false,
                message: 'Booking not found',
                debug: { bookingId, userId, fallbackTried: true, allBookings: allBookings.map(b => b._id) }
            });
        }
// TEMP DEBUG: Get current user and their bookings
const debugUserBookings = async (req, res) => {
    const userId = req.user.id;
    const bookings = await Booking.find({ customer: userId });
    res.json({ userId, bookings });
};
        // Map booking.status to step and label
        let statusStep = 0;
        let statusLabel = 'Pending Provider';
        // If provider is assigned (not TBD/null/undefined), update step/label
        let providerAssigned = false;
        if (booking.provider) {
            // Normalize and check for any 'tbd' in provider name
            const first = (booking.provider.firstName || '').trim().toLowerCase();
            const last = (booking.provider.lastName || '').trim().toLowerCase();
            const fullName = `${first} ${last}`.trim();
            if (!first.includes('tbd') && !last.includes('tbd') && !fullName.includes('tbd')) {
                providerAssigned = true;
            }
        }
        if (providerAssigned) {
            statusStep = 1;
            statusLabel = 'Provider Assigned';
        }
        if (booking.status === 'confirmed') {
            statusStep = 2;
            statusLabel = 'Service Accepted';
        } else if (booking.status === 'in_progress') {
            statusStep = 3;
            statusLabel = 'Service In Progress';
        } else if (booking.status === 'completed') {
            statusStep = 4;
            statusLabel = 'Service Completed';
        }
        res.json({
            status: booking.status,
            statusStep,
            statusLabel,
            provider: booking.provider ? {
                name: booking.provider.firstName + ' ' + booking.provider.lastName,
                profileImage: booking.provider.profileImage
            } : null,
            location: booking.providerLocation || null // Adjust field as needed
        });
    } catch (error) {
        console.error('Track service error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error tracking service'
        });
    }
};
const User = require('../models/User');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// @desc    Get user dashboard data
// @route   GET /api/users/dashboard
// @access  Private (User)
const getUserDashboard = async (req, res) => {
    try {
        const userId = req.user.id;

        // Get recent bookings (newest first)
        const recentBookings = await Booking.find({ customer: userId })
            .populate('service', 'name category images')
            .populate('provider', 'firstName lastName profileImage')
            .sort({ createdAt: -1 }) // Ensure newest bookings are first
            .limit(5);

        // Get booking statistics
        const bookingStats = await Booking.aggregate([
            { $match: { customer: userId } },
            // ...existing code...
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
        // Ensure address object is always present
        if (!user.address) {
            user.address = {
                street: '',
                city: '',
                state: '',
                zipCode: '',
                coordinates: { latitude: null, longitude: null }
            };
        }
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
        console.log('[Profile Update] User ID:', req.user._id);
        console.log('[Profile Update] Incoming data:', req.body);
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
            console.log('[Profile Update] User not found for ID:', req.user._id);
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
                console.log('[Profile Update] Passwords do not match for user:', req.user._id);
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
        console.log('[Profile Update] User saved:', user._id);

        // Return user without password
        const updatedUser = await User.findById(user._id).select('-password');
        console.log('[Profile Update] Updated user:', updatedUser);

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: updatedUser
        });

    } catch (error) {
        console.error('[Profile Update] Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating profile'
        });
    }
};

// @desc    Delete user account
// @route   DELETE /api/user/profile
// @access  Private (User)
const deleteUserAccount = async (req, res) => {
    try {
        const userId = req.user._id;
        await User.findByIdAndDelete(userId);
        res.json({ success: true, message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ success: false, message: 'Server error deleting account' });
    }
};

module.exports = {
    getUserDashboard,
    getUserBookings,
    getUserBooking,
    cancelBooking,
    submitReview,
    getUserProfile,
    updateUserProfile,
    trackService,
    deleteUserAccount
};