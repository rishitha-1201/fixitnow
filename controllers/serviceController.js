const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// @desc    Get all services
// @route   GET /api/services
// @access  Public
const getServices = async (req, res) => {
    try {
        const {
            category,
            city,
            minPrice,
            maxPrice,
            rating,
            search,
            page = 1,
            limit = 10,
            sort = '-rating.average'
        } = req.query;

        // Build query
        let query = { isActive: true };

        if (category && category !== 'all') {
            query.category = category;
        }

        if (city) {
            query['serviceArea.cities'] = { $in: [new RegExp(city, 'i')] };
        }

        if (minPrice || maxPrice) {
            query.basePrice = {};
            if (minPrice) query.basePrice.$gte = Number(minPrice);
            if (maxPrice) query.basePrice.$lte = Number(maxPrice);
        }

        if (rating) {
            query['rating.average'] = { $gte: Number(rating) };
        }

        if (search) {
            query.$text = { $search: search };
        }

        // Execute query
        const services = await Service.find(query)
            .populate('provider', 'firstName lastName profileImage rating')
            .sort(sort)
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
        console.error('Get services error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching services'
        });
    }
};

// @desc    Get single service
// @route   GET /api/services/:id
// @access  Public
const getService = async (req, res) => {
    try {
        const service = await Service.findById(req.params.id)
            .populate('provider', 'firstName lastName profileImage phone email address');

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        // Get recent reviews
        const reviews = await Review.find({ 
            service: service._id, 
            isVisible: true 
        })
        .populate('customer', 'firstName lastName profileImage')
        .sort('-createdAt')
        .limit(5);

        res.status(200).json({
            success: true,
            service,
            reviews
        });

    } catch (error) {
        console.error('Get service error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching service'
        });
    }
};

// @desc    Book a service
// @route   POST /api/services/:id/book
// @access  Private (Customer)
const bookService = async (req, res) => {
    try {
        const { scheduledDate, scheduledTime, address, problem } = req.body;

        // Check if service exists
        const service = await Service.findById(req.params.id).populate('provider');
        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Service not found'
            });
        }

        // Check if user is trying to book their own service
        if (service.provider._id.toString() === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'You cannot book your own service'
            });
        }

        // Create booking
        const booking = await Booking.create({
            customer: req.user.id,
            provider: service.provider._id,
            service: service._id,
            scheduledDate,
            scheduledTime,
            address,
            problem,
            pricing: {
                baseAmount: service.basePrice,
                totalAmount: service.basePrice
            }
        });

        await booking.populate([
            { path: 'customer', select: 'firstName lastName phone email' },
            { path: 'provider', select: 'firstName lastName phone email' },
            { path: 'service', select: 'name category' }
        ]);

        res.status(201).json({
            success: true,
            message: 'Service booked successfully',
            booking
        });

    } catch (error) {
        console.error('Book service error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error booking service'
        });
    }
};

// @desc    Get service categories
// @route   GET /api/services/categories
// @access  Public
const getCategories = async (req, res) => {
    try {
        const categories = [
            { value: 'plumbing', label: 'Plumbing', icon: '🔧' },
            { value: 'electrical', label: 'Electrical', icon: '⚡' },
            { value: 'appliance-repair', label: 'Appliance Repair', icon: '🔌' },
            { value: 'carpentry', label: 'Carpentry', icon: '🔨' },
            { value: 'painting', label: 'Painting', icon: '🎨' },
            { value: 'cleaning', label: 'Cleaning', icon: '🧹' },
            { value: 'gardening', label: 'Gardening', icon: '🌱' },
            { value: 'pest-control', label: 'Pest Control', icon: '🐛' },
            { value: 'ac-repair', label: 'AC Repair', icon: '❄️' },
            { value: 'home-security', label: 'Home Security', icon: '🔒' },
            { value: 'other', label: 'Other', icon: '🏠' }
        ];

        res.status(200).json({
            success: true,
            categories
        });

    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching categories'
        });
    }
};

// @desc    Get available services for booking
// @route   GET /api/services/available
// @access  Private (User)
const getAvailableServices = async (req, res) => {
    try {
        const {
            category,
            search,
            minPrice,
            maxPrice,
            rating,
            limit = 20
        } = req.query;

        // Build query for active services
        let query = { isActive: true };

        if (category) {
            query.category = category;
        }

        if (minPrice || maxPrice) {
            query.basePrice = {};
            if (minPrice) query.basePrice.$gte = Number(minPrice);
            if (maxPrice) query.basePrice.$lte = Number(maxPrice);
        }

        if (rating) {
            query['rating.average'] = { $gte: Number(rating) };
        }

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { category: { $regex: search, $options: 'i' } }
            ];
        }

        const services = await Service.find(query)
            .populate('provider', 'firstName lastName rating')
            .select('name description category basePrice rating totalBookings duration')
            .sort('-rating.average')
            .limit(Number(limit));

        // Format services for frontend
        const formattedServices = services.map(service => ({
            _id: service._id,
            title: service.name, // Map name to title for frontend compatibility
            name: service.name, // Also include name field
            description: service.description,
            category: service.category,
            price: service.basePrice,
            rating: service.rating?.average || 4.5,
            reviewCount: service.rating?.count || service.totalBookings || 0,
            provider: service.provider ? {
                name: `${service.provider.firstName} ${service.provider.lastName}`,
                rating: service.provider.rating?.average || 4.5
            } : null,
            estimatedDuration: Math.floor(service.duration / 60) + (service.duration % 60 > 0 ? '.5' : '') + ' hours'
        }));

        res.json({
            success: true,
            services: formattedServices,
            total: formattedServices.length
        });

    } catch (error) {
        console.error('Get available services error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching available services'
        });
    }
};

module.exports = {
    getServices,
    getService,
    bookService,
    getCategories,
    getAvailableServices
};