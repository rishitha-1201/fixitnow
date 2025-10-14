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

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    totalUsers,
                    totalProviders,
                    totalServices,
                    totalBookings,
                    totalRevenue: revenueData.length > 0 ? revenueData[0].totalRevenue : 0,
                    completedBookings: revenueData.length > 0 ? revenueData[0].totalCompletedBookings : 0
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
        const { page = 1, limit = 10, role, search, status } = req.query;

        let query = {};
        
        if (role && role !== 'all') {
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

        const total = await User.countDocuments(query);

        res.status(200).json({
            success: true,
            count: users.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
            users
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
        const { page = 1, limit = 10, status, search } = req.query;

        let query = {};
        
        if (status && status !== 'all') {
            query.status = status;
        }

        if (search) {
            query.bookingId = { $regex: search, $options: 'i' };
        }

        const bookings = await Booking.find(query)
            .populate('customer', 'firstName lastName email phone')
            .populate('provider', 'firstName lastName email phone')
            .populate('service', 'name category')
            .sort('-createdAt')
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Booking.countDocuments(query);

        res.status(200).json({
            success: true,
            count: bookings.length,
            total,
            pages: Math.ceil(total / limit),
            currentPage: page,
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

module.exports = {
    getAdminDashboard,
    getAllUsers,
    getUser,
    updateUserStatus,
    getAllServices,
    getAllBookings,
    getAnalytics
};