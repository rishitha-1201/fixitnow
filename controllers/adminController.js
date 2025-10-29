// @desc    Get all reviews for admin
// @route   GET /api/admin/reviews/all
// @access  Private (Admin)
const getAllReviews = async (req, res) => {
    try {
        const reviews = await Review.find({})
            .populate('customer', 'firstName lastName')
            .populate('provider', 'firstName lastName')
            .populate('service', 'name')
            .sort({ createdAt: -1 });
        const formatted = reviews.map(r => ({
            date: r.createdAt ? r.createdAt.toISOString().slice(0, 10) : '',
            reviewer: r.customer ? `${r.customer.firstName} ${r.customer.lastName}` : '',
            provider: r.provider ? `${r.provider.firstName} ${r.provider.lastName}` : '',
            service: r.service ? r.service.name : '',
            rating: r.rating && r.rating.overall ? r.rating.overall : '',
            text: r.review && r.review.comment ? r.review.comment : ''
        }));
        res.json({ success: true, reviews: formatted });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ success: false, message: 'Server error fetching reviews' });
    }
};
// @desc    Get day-wise earnings for admin
// @route   GET /api/admin/earnings/daywise
// @access  Private (Admin)
const getDaywiseEarnings = async (req, res) => {
    console.log('--- Aggregation Debug ---');
    try {
        // Group completed bookings by day and provider, sum totalAmount
        const earnings = await Booking.aggregate([
            { $match: { 'pricing.totalAmount': { $gt: 0 }, provider: { $ne: null }, status: 'completed' } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' },
                        day: { $dayOfMonth: '$createdAt' }
                    },
                    total: { $sum: '$pricing.totalAmount' }
                }
            },
            { $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 } }
        ]);

        // Format for frontend
        const formatted = earnings.map(e => ({
            date: `${e._id.year}-${String(e._id.month).padStart(2, '0')}-${String(e._id.day).padStart(2, '0')}`,
            total: e.total
        }));
        res.json({ success: true, earnings: formatted });
    } catch (error) {
        console.error('Error fetching daywise earnings:', error);
        res.status(500).json({ success: false, message: 'Server error fetching earnings' });
    }
};
const User = require('../models/User');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// @desc    Get admin dashboard data
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getAdminDashboard = async (req, res) => {
    try {
        // Get user statistics
        const totalUsers = await User.countDocuments({ role: 'user' });
        const totalProviders = await User.countDocuments({ role: 'provider' });
        const totalServices = await Service.countDocuments({ isActive: true });
        const totalBookings = await Booking.countDocuments();

        // Get recent registrations
        const recentUsers = await User.find({ role: { $in: ['user', 'provider'] } })
            .select('firstName lastName email role createdAt')
            .sort('-createdAt')
            .limit(5);

        // Get booking statistics by status
        const bookingStats = await Booking.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Get revenue data
        const revenueData = await Booking.aggregate([
            { $match: { status: 'completed' } },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$pricing.totalAmount' },
                    totalCompletedBookings: { $sum: 1 }
                }
            }
        ]);

        // Get monthly revenue
        const monthlyRevenue = await Booking.aggregate([
            { 
                $match: { 
                    status: 'completed',
                    createdAt: {
                        $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1)
                    }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    revenue: { $sum: '$pricing.totalAmount' },
                    bookings: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        // Get top-rated services
        const topServices = await Service.find({ isActive: true })
            .populate('provider', 'firstName lastName')
            .sort('-rating.average')
            .limit(5);

        // Get category distribution
        const categoryStats = await Service.aggregate([
            { $match: { isActive: true } },
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Calculate completed bookings for current month
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const completedBookingsMonth = await Booking.countDocuments({
            status: 'completed',
            createdAt: {
                $gte: new Date(currentYear, currentMonth, 1),
                $lt: new Date(currentYear, currentMonth + 1, 1)
            }
        });

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    totalUsers,
                    totalProviders,
                    totalServices,
                    totalBookings,
                    totalRevenue: revenueData.length > 0 ? revenueData[0].totalRevenue : 0,
                    completedBookings: revenueData.length > 0 ? revenueData[0].totalCompletedBookings : 0,
                    completedBookingsMonth
                },
                recentUsers,
                bookingStats,
                monthlyRevenue,
                topServices,
                categoryStats
            }
        });

    } catch (error) {
        console.error('Get admin dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching dashboard data'
        });
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 10, role: roleRaw, search, status } = req.query;

        let query = {};
        const role = roleRaw || 'all';
        if (role !== 'all') {
            query.role = role;
        }

        if (status && status !== 'all') {
            query.isActive = status === 'active';
        }

        if (search) {
            query.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const users = await User.find(query)
            .select('-password')
            .sort('-createdAt')
            .limit(limit * 1)
            .skip((page - 1) * limit);

        // Add fullName to each user for frontend display
        const usersWithFullName = users.map(user => ({
            ...user.toObject(),
            fullName: user.fullName
        }));

        const total = await User.countDocuments(query);

        res.status(200).json({
            success: true,
            count: usersWithFullName.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
            users: usersWithFullName
        });

    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching users'
        });
    }
};

// @desc    Get single user
// @route   GET /api/admin/users/:id
// @access  Private (Admin)
const getUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get user's bookings if customer
        let bookings = [];
        if (user.role === 'user') {
            bookings = await Booking.find({ customer: user._id })
                .populate('service', 'name category')
                .populate('provider', 'firstName lastName')
                .sort('-createdAt')
                .limit(10);
        }

        // Get user's services if provider
        let services = [];
        if (user.role === 'provider') {
            services = await Service.find({ provider: user._id })
                .sort('-createdAt')
                .limit(10);
        }

        res.status(200).json({
            success: true,
            user,
            bookings,
            services
        });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching user'
        });
    }
};

// @desc    Update user status
// @route   PUT /api/admin/users/:id/status
// @access  Private (Admin)
const updateUserStatus = async (req, res) => {
    try {
        const { isActive } = req.body;

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isActive },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
            user
        });

    } catch (error) {
        console.error('Update user status error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating user status'
        });
    }
};

// @desc    Get all services
// @route   GET /api/admin/services
// @access  Private (Admin)
const getAllServices = async (req, res) => {
    try {
        const { page = 1, limit = 10, category, status, search } = req.query;

        let query = {};
        
        if (category && category !== 'all') {
            query.category = category;
        }

        if (status && status !== 'all') {
            query.isActive = status === 'active';
        }

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        const services = await Service.find(query)
            .populate('provider', 'firstName lastName email')
            .sort('-createdAt')
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Service.countDocuments(query);

        res.status(200).json({
            success: true,
            count: services.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
            services
        });

    } catch (error) {
        console.error('Get all services error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching services'
        });
    }
};

// @desc    Get all bookings
// @route   GET /api/admin/bookings
// @access  Private (Admin)
const getAllBookings = async (req, res) => {
    try {
        // Always return all bookings for admin dashboard unless status/search is specified
        let query = {};
        const { status, search } = req.query;

        if (status && status !== 'all') {
            query.status = status;
        }
        if (search) {
            query.bookingId = { $regex: search, $options: 'i' };
        }

        // Remove pagination for admin dashboard
        const bookings = await Booking.find(query)
            .populate('customer', 'firstName lastName email phone')
            .populate('provider', 'firstName lastName email phone')
            .populate('service', 'name category')
            .sort('-createdAt');

        const total = await Booking.countDocuments(query);

        res.status(200).json({
            success: true,
            count: bookings.length,
            total,
            bookings
        });
    } catch (error) {
        console.error('Get all bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching bookings'
        });
    }
};

// @desc    Get analytics data
// @route   GET /api/admin/analytics
// @access  Private (Admin)
const getAnalytics = async (req, res) => {
    try {
        const { period = 'month' } = req.query;

        let dateFilter = {};
        const now = new Date();
        
        if (period === 'week') {
            dateFilter = { $gte: new Date(now.setDate(now.getDate() - 7)) };
        } else if (period === 'month') {
            dateFilter = { $gte: new Date(now.setMonth(now.getMonth() - 1)) };
        } else if (period === 'year') {
            dateFilter = { $gte: new Date(now.setFullYear(now.getFullYear() - 1)) };
        }

        // User growth
        const userGrowth = await User.aggregate([
            { $match: { createdAt: dateFilter, role: { $ne: 'admin' } } },
            {
                $group: {
                    _id: {
                        date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }
                    },
                    users: { $sum: 1 }
                }
            },
            { $sort: { '_id.date': 1 } }
        ]);

        // Revenue growth
        const revenueGrowth = await Booking.aggregate([
            { $match: { createdAt: dateFilter, status: 'completed' } },
            {
                $group: {
                    _id: {
                        date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }
                    },
                    revenue: { $sum: '$pricing.totalAmount' },
                    bookings: { $sum: 1 }
                }
            },
            { $sort: { '_id.date': 1 } }
        ]);

        // Service category performance
        const categoryPerformance = await Booking.aggregate([
            { $match: { createdAt: dateFilter, status: 'completed' } },
            {
                $lookup: {
                    from: 'services',
                    localField: 'service',
                    foreignField: '_id',
                    as: 'serviceData'
                }
            },
            { $unwind: '$serviceData' },
            {
                $group: {
                    _id: '$serviceData.category',
                    revenue: { $sum: '$pricing.totalAmount' },
                    bookings: { $sum: 1 }
                }
            },
            { $sort: { revenue: -1 } }
        ]);

        res.status(200).json({
            success: true,
            analytics: {
                userGrowth,
                revenueGrowth,
                categoryPerformance
            }
        });

    } catch (error) {
        console.error('Get analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching analytics'
        });
    }
};

// @desc    Get system health information
// @route   GET /api/admin/system-health
// @access  Private (Admin)
const getSystemHealth = async (req, res) => {
    try {
        const mongoose = require('mongoose');
        const os = require('os');
        const { performance } = require('perf_hooks');
        
        // Database health check
        const dbState = mongoose.connection.readyState;
        const dbStateMap = {
            0: 'Disconnected',
            1: 'Connected',
            2: 'Connecting',
            3: 'Disconnecting'
        };

        // System metrics
        const uptime = process.uptime();
        const memoryUsage = process.memoryUsage();
        const cpuUsage = process.cpuUsage();
        const systemUptime = os.uptime();

        // Database metrics
        const totalUsers = await User.countDocuments();
        const totalServices = await Service.countDocuments();
        const totalBookings = await Booking.countDocuments();
        const activeUsers = await User.countDocuments({ isActive: true });

        // Recent activity (last 24 hours)
        const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const recentBookings = await Booking.countDocuments({ createdAt: { $gte: last24Hours } });
        const recentUsers = await User.countDocuments({ createdAt: { $gte: last24Hours } });

        // API response time test
        const apiStartTime = performance.now();
        await User.findOne().limit(1);
        const apiResponseTime = Math.round(performance.now() - apiStartTime);

        // Memory usage calculations
        const totalMemory = os.totalmem();
        const freeMemory = os.freemem();
        const usedMemory = totalMemory - freeMemory;
        const memoryUsagePercentage = ((usedMemory / totalMemory) * 100).toFixed(2);

        // CPU load average
        const loadAverage = os.loadavg();

        res.status(200).json({
            success: true,
            data: {
                database: {
                    status: dbStateMap[dbState] || 'Unknown',
                    healthy: dbState === 1,
                    responseTime: apiResponseTime,
                    collections: {
                        users: totalUsers,
                        services: totalServices,
                        bookings: totalBookings,
                        activeUsers: activeUsers
                    }
                },
                server: {
                    uptime: {
                        process: Math.floor(uptime),
                        system: Math.floor(systemUptime)
                    },
                    memory: {
                        used: Math.round(memoryUsage.rss / 1024 / 1024),
                        heap: Math.round(memoryUsage.heapUsed / 1024 / 1024),
                        total: Math.round(totalMemory / 1024 / 1024),
                        free: Math.round(freeMemory / 1024 / 1024),
                        usagePercentage: parseFloat(memoryUsagePercentage)
                    },
                    cpu: {
                        usage: cpuUsage,
                        loadAverage: loadAverage.map(avg => parseFloat(avg.toFixed(2)))
                    }
                },
                activity: {
                    recentBookings24h: recentBookings,
                    recentUsers24h: recentUsers,
                    timestamp: new Date()
                },
                health: {
                    overall: dbState === 1 && memoryUsagePercentage < 90 ? 'Healthy' : 'Warning',
                    checks: {
                        database: dbState === 1,
                        memory: memoryUsagePercentage < 90,
                        apiResponse: apiResponseTime < 1000
                    }
                }
            }
        });

    } catch (error) {
        console.error('System health check error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching system health data',
            error: error.message
        });
    }
};

// @desc    Get all providers
// @route   GET /api/admin/providers
// @access  Private (Admin)
const getAllProviders = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, status } = req.query;
        let query = { role: 'provider' };

        if (status && status !== 'all') {
            query.isActive = status === 'active';
        }

        if (search) {
            query.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const providers = await User.find(query)
            .select('-password')
            .sort('-createdAt')
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await User.countDocuments(query);

        res.status(200).json({
            success: true,
            count: providers.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
            providers
        });
    } catch (error) {
        console.error('Get all providers error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching providers'
        });
    }
};

module.exports = {
    getAdminDashboard,
    getAllUsers,
    getUser,
    updateUserStatus,
    getAllServices,
    getAllBookings,
    getAnalytics,
    getSystemHealth,
    getAllProviders,
    getDaywiseEarnings,
    getAllReviews
};