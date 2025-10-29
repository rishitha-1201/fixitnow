// @desc    Get provider profile
// @route   GET /api/providers/profile
// @access  Private (Provider)
const getProviderProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('firstName lastName email phone address');
        if (!user) return res.status(404).json({ success: false, message: 'Provider not found' });
        res.status(200).json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error fetching profile' });
    }
};

// @desc    Update provider profile
// @route   PUT /api/providers/profile
// @access  Private (Provider)
const updateProviderProfile = async (req, res) => {
    try {
        const updates = {};
        ['firstName', 'lastName', 'phone', 'address'].forEach(field => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });
        const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select('firstName lastName email phone address');
        if (!user) return res.status(404).json({ success: false, message: 'Provider not found' });
        res.status(200).json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error updating profile' });
    }
};
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const User = require('../models/User');

// @desc    Get provider dashboard data
// @route   GET /api/providers/dashboard
// @access  Private (Provider)
const getProviderDashboard = async (req, res) => {
    try {
        const providerId = req.user._id;
        console.log('🔍 API CALL: Provider dashboard requested for ID:', providerId);
        console.log('🔍 Provider details:', req.user.firstName, req.user.lastName, req.user.email);

        // Get recent bookings
        const recentBookings = await Booking.find({ provider: providerId })
            .populate('customer', 'firstName lastName profileImage phone')
            .populate('service', 'name category')
            .sort('-createdAt')
            .limit(5);

        // Get booking statistics
        const bookingStats = await Booking.aggregate([
            { $match: { provider: providerId } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Get earnings data - try multiple field names
        const completedBookings = await Booking.find({ 
            provider: providerId,
            status: 'completed'
        });
        
        console.log('🔍 Found completed bookings:', completedBookings.length);
        console.log('🔍 Searching for bookings with provider ID:', providerId);
        
        let totalEarnings = 0;
        completedBookings.forEach(booking => {
            const amount = booking.pricing?.totalAmount || booking.totalAmount || booking.amount || 0;
            console.log('💰 Booking amount:', amount, 'from:', booking._id);
            totalEarnings += amount;
        });
        
        console.log('💰 Total calculated earnings:', totalEarnings);
        
        const earningsData = [{
            _id: null,
            totalEarnings: totalEarnings,
            totalJobs: completedBookings.length
        }];

        // Get monthly earnings - simplified approach with better error handling
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        console.log('📅 Calculating monthly earnings for:', currentYear, currentMonth + 1);
        
        // Simple date range for current month
        const startOfMonth = new Date(currentYear, currentMonth, 1);
        const endOfMonth = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
        
        console.log('📅 Date range:', startOfMonth, 'to', endOfMonth);
        
        // Get all completed bookings and filter by current month in JavaScript for better accuracy
        const allCompletedBookings = await Booking.find({
            provider: providerId,
            status: 'completed'
        });
        
        console.log('📊 All completed bookings found:', allCompletedBookings.length);
        
        const monthlyCompletedBookings = allCompletedBookings.filter(booking => {
            // Use completedAt if available, otherwise fall back to updatedAt, then createdAt
            const relevantDate = booking.completedAt || booking.updatedAt || booking.createdAt;
            
            if (!relevantDate) return false;
            
            const bookingDate = new Date(relevantDate);
            const bookingMonth = bookingDate.getMonth();
            const bookingYear = bookingDate.getFullYear();
            
            const isCurrentMonth = bookingMonth === currentMonth && bookingYear === currentYear;
            
            if (isCurrentMonth) {
                console.log(`📅 Including booking ${booking._id} from ${bookingDate.toDateString()}`);
            }
            
            return isCurrentMonth;
        });
        
        console.log('📊 Monthly completed bookings found:', monthlyCompletedBookings.length);
        
        let monthlyEarningsTotal = 0;
        monthlyCompletedBookings.forEach(booking => {
            const amount = booking.pricing?.totalAmount || booking.totalAmount || booking.amount || 0;
            console.log('💰 Monthly booking amount:', amount);
            monthlyEarningsTotal += amount;
        });
        
        console.log('💰 Total monthly earnings calculated:', monthlyEarningsTotal);
        
        const monthlyEarnings = [{
            _id: { year: currentYear, month: currentMonth + 1 },
            earnings: monthlyEarningsTotal,
            jobs: monthlyCompletedBookings.length
        }];

        // Get average rating
        const ratingData = await Review.aggregate([
            { $match: { provider: providerId, isVisible: true } },
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: '$rating.overall' },
                    totalReviews: { $sum: 1 }
                }
            }
        ]);

        // Get pending requests count (unassigned requests available to all providers)
        console.log('🔍 Querying for pending unassigned requests...');
        const pendingQuery = {
            status: 'pending',
            $or: [
                { provider: null },
                { provider: { $exists: false } }
            ]
        };
        console.log('📋 Query:', JSON.stringify(pendingQuery, null, 2));
        const pendingRequests = await Booking.countDocuments(pendingQuery);
        console.log('📊 Found pending unassigned requests:', pendingRequests);

        res.status(200).json({
            success: true,
            data: {
                provider: {
                    id: req.user._id,
                    firstName: req.user.firstName,
                    lastName: req.user.lastName,
                    email: req.user.email,
                    profileImage: req.user.profileImage
                },
                recentBookings,
                stats: {
                    totalEarnings: Number(totalEarnings) || 0, // Ensure it's a valid number
                    monthlyEarnings: Number(monthlyEarningsTotal) || 0, // Ensure it's a valid number
                    totalJobs: earningsData.length > 0 ? earningsData[0].totalJobs : 0,
                    averageRating: ratingData.length > 0 ? (Number(ratingData[0].averageRating) || 0) : 0,
                    totalReviews: ratingData.length > 0 ? ratingData[0].totalReviews : 0,
                    pendingRequests: Number(pendingRequests) || 0,
                    bookingsByStatus: bookingStats,
                    monthlyEarnings
                }
            }
        });

    } catch (error) {
        console.error('Get provider dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching dashboard data'
        });
    }
};

// @desc    Get provider services
// @route   GET /api/providers/services
// @access  Private (Provider)
const getProviderServices = async (req, res) => {
    try {
        const { status } = req.query;
        let query = { provider: req.user._id };
        if (status === 'completed') {
            query.status = 'completed';
        }
        const services = await Service.find(query)
            .sort('-createdAt');

        res.status(200).json({
            success: true,
            count: services.length,
            services
        });

    } catch (error) {
        console.error('Get provider services error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching services'
        });
    }
};

// @desc    Create new service
// @route   POST /api/providers/services
// @access  Private (Provider)
const createService = async (req, res) => {
    try {
        const serviceData = {
            ...req.body,
            provider: req.user._id
        };

        const service = await Service.create(serviceData);

        res.status(201).json({
            success: true,
            message: 'Service created successfully',
            service
        });

    } catch (error) {
        console.error('Create service error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating service'
        });
    }
};

// @desc    Update service
// @route   PUT /api/providers/services/:id
// @access  Private (Provider)
const updateService = async (req, res) => {
    try {
        const service = await Service.findOne({
            _id: req.params.id,
            provider: req.user._id
        });

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        const updatedService = await Service.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        res.status(200).json({
            success: true,
            message: 'Service updated successfully',
            service: updatedService
        });

    } catch (error) {
        console.error('Update service error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating service'
        });
    }
};

// @desc    Delete service
// @route   DELETE /api/providers/services/:id
// @access  Private (Provider)
const deleteService = async (req, res) => {
    try {
        const service = await Service.findOne({
            _id: req.params.id,
            provider: req.user._id
        });

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        await Service.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Service deleted successfully'
        });

    } catch (error) {
        console.error('Delete service error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting service'
        });
    }
};

// @desc    Get provider bookings
// @route   GET /api/providers/bookings
// @access  Private (Provider)
const getProviderBookings = async (req, res) => {
    try {
        const { page = 1, limit = 10, status } = req.query;
        
        let query;
        
        if (status === 'pending') {
            // Show all unassigned pending requests to all providers
            console.log('🔍 Provider requesting pending bookings...');
            query = { 
                status: 'pending',
                $or: [
                    { provider: null },
                    { provider: { $exists: false } }
                ]
            };
            console.log('📋 Bookings query for pending:', JSON.stringify(query, null, 2));
        } else {
            // For other statuses, show only bookings assigned to this provider
            console.log('🔍 Provider requesting assigned bookings...');
            console.log('🔍 Provider ID from token:', req.user._id);
            console.log('🔍 Provider ID type:', typeof req.user._id);
            query = { provider: req.user._id };
            if (status && status !== 'all') {
                query.status = status;
            }
            console.log('📋 Bookings query for assigned bookings:', JSON.stringify(query, null, 2));
        }

        const bookings = await Booking.find(query)
            .populate('customer', 'firstName lastName profileImage phone')
            .populate('service', 'name category basePrice')
            .sort('-createdAt')
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Booking.countDocuments(query);
        console.log('📊 Found bookings:', bookings.length, 'Total:', total);
        
        if (bookings.length > 0) {
            console.log('📝 Sample booking details:', {
                _id: bookings[0]._id,
                status: bookings[0].status,
                provider: bookings[0].provider,
                providerString: bookings[0].provider?.toString(),
                userIdString: req.user._id.toString(),
                match: bookings[0].provider?.toString() === req.user._id.toString()
            });
        }
        
        // Double-check: manually count assigned bookings for this provider
        const manualCount = await Booking.countDocuments({ 
            provider: req.user._id,
            status: { $in: ['confirmed', 'ongoing', 'completed'] }
        });
        console.log('📊 Manual count of assigned bookings (confirmed/ongoing/completed):', manualCount);

        res.status(200).json({
            success: true,
            count: bookings.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
            bookings
        });

    } catch (error) {
        console.error('Get provider bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching bookings'
        });
    }
};

// @desc    Update booking status
// @route   PUT /api/providers/bookings/:id/status
// @access  Private (Provider)
const updateBookingStatus = async (req, res) => {
    console.log('🔔 [DEBUG] updateBookingStatus route hit! Params:', req.params, 'Body:', req.body, 'User:', req.user?._id);
    try {
        const { status, note, paymentStatus } = req.body;

        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Check if this is an unassigned booking or belongs to this provider
        if (booking.provider && booking.provider.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this booking'
            });
        }

        // If accepting an unassigned booking, assign it to this provider
        if (!booking.provider && status === 'confirmed') {
            console.log(`✅ Assigning booking ${booking._id} to provider ${req.user._id}`);
            booking.provider = req.user._id;
        }

        // Update booking status
        booking.status = status;
        
        console.log(`📊 Updated booking ${booking._id}: status=${status}, provider=${booking.provider}`);
        
        // If completing the service, automatically mark payment as completed and set completion timestamp
        if (status === 'completed') {
            if (!booking.payment) {
                booking.payment = {};
            }
            booking.payment.status = 'completed';
            booking.payment.completedAt = new Date();
            booking.completedAt = new Date();
            
            console.log(`🎉 Service completed for booking ${booking._id}, amount: $${booking.pricing?.totalAmount || 0}`);
        }
        
        // Update payment status if provided separately
        if (paymentStatus) {
            if (!booking.payment) {
                booking.payment = {};
            }
            booking.payment.status = paymentStatus;
            
            // If payment is completed, record completion date
            if (paymentStatus === 'completed') {
                booking.payment.completedAt = new Date();
                booking.completedAt = new Date();
                
                console.log(`💰 Payment completed for booking ${booking._id}, amount: $${booking.pricing?.totalAmount || 0}`);
            }
        }
        
        // Add timeline entry
        if (note) {
            booking.timeline.push({
                status,
                timestamp: new Date(),
                note
            });
        }

        await booking.save();

        await booking.populate([
            { path: 'customer', select: 'firstName lastName phone' },
            { path: 'service', select: 'name category' }
        ]);

        res.status(200).json({
            success: true,
            message: 'Booking status updated successfully',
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

// @desc    Get provider reviews
// @route   GET /api/providers/reviews
// @access  Private (Provider)
const getProviderReviews = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;

        const reviews = await Review.find({ 
            provider: req.user._id,
            isVisible: true 
        })
        .populate('customer', 'firstName lastName profileImage')
        .populate('service', 'name category')
        .sort('-createdAt')
        .limit(limit * 1)
        .skip((page - 1) * limit);

        const total = await Review.countDocuments({ 
            provider: req.user._id,
            isVisible: true 
        });

        res.status(200).json({
            success: true,
            count: reviews.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
            reviews
        });

    } catch (error) {
        console.error('Get provider reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching reviews'
        });
    }
};

// @desc    Get day-wise earnings for provider
// @route   GET /api/providers/earnings
// @access  Private (Provider)
const getProviderEarnings = async (req, res) => {
    try {
        const providerId = req.user._id;
        // Aggregate completed bookings by day
        const earnings = await Booking.aggregate([
            { $match: {
                provider: providerId,
                status: 'completed',
                'payment.status': 'completed'
            }},
            { $project: {
                date: {
                    $dateToString: { format: "%Y-%m-%d", date: { $ifNull: ["$completedAt", "$updatedAt"] } }
                },
                amount: { $ifNull: ["$pricing.totalAmount", "$totalAmount", "$amount", 0] }
            }},
            { $group: {
                _id: "$date",
                totalEarnings: { $sum: "$amount" },
                jobsCompleted: { $sum: 1 }
            }},
            { $sort: { _id: -1 } }
        ]);
        res.status(200).json({ success: true, earnings });
    } catch (error) {
        console.error('Get provider earnings error:', error);
        res.status(500).json({ success: false, message: 'Server error fetching earnings' });
    }
};

module.exports = {
    getProviderDashboard,
    getProviderServices,
    createService,
    updateService,
    deleteService,
    getProviderBookings,
    updateBookingStatus,
    getProviderReviews,
    getProviderEarnings,
    getProviderProfile,
    updateProviderProfile
};
