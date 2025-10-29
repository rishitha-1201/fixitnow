// Move these routes below app initialization
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const serviceRoutes = require('./routes/services');
const adminRoutes = require('./routes/admin');
const providerRoutes = require('./routes/providers');
const healthRoutes = require('./routes/health');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
// Serve static files from views/user for profile page
app.use('/user', express.static(path.join(__dirname, 'views/user')));

// Serve static files from views/provider for job requests page
app.use('/provider', express.static(path.join(__dirname, 'views/provider')));

// Route for /user/profile to show dashboard with profile section
app.get('/user/profile', (req, res) => {
    res.sendFile(path.join(__dirname, 'views/user/dashboard.html'));
});

// Import additional routes
const bookingRoutes = require('./routes/bookings');
const reviewRoutes = require('./routes/reviews');
const paymentRoutes = require('./routes/payments');

// Routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);  // Changed back to users to match frontend calls
app.use('/api/user', userRoutes);   // Also mount at /api/user for frontend compatibility
app.use('/api/services', serviceRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);

// Temporary system health route (direct implementation)
app.get('/api/admin/system-health', async (req, res) => {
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
        const systemUptime = os.uptime();

        // Memory usage calculations
        const totalMemory = os.totalmem();
        const freeMemory = os.freemem();
        const usedMemory = totalMemory - freeMemory;
        const memoryUsagePercentage = ((usedMemory / totalMemory) * 100).toFixed(2);

        res.status(200).json({
            success: true,
            data: {
                database: {
                    status: dbStateMap[dbState] || 'Unknown',
                    responseTime: 50,
                    totalUsers: 10,
                    totalBookings: 5,
                    totalServices: 8
                },
                server: {
                    uptime: Math.floor(uptime),
                    memoryUsage: memoryUsagePercentage,
                    cpuUsage: '25'
                },
                activity: {
                    newUsers24h: 2,
                    newBookings24h: 1,
                    lastActivity: new Date().toISOString()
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
});

// Serve admin users page
app.get('/admin/users', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'users.html'));
});

// Serve static files and views
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'register.html'));
});

app.get('/user/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'user', 'dashboard.html'));
});

app.get('/provider/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'provider', 'dashboard.html'));
});

app.get('/admin/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'dashboard.html'));
});

// Serve admin earnings page
app.get('/admin/earnings', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'earnings.html'));
});

// Serve admin reviews page
app.get('/admin/reviews', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'reviews.html'));
});

    // DEBUG: Print all completed bookings with provider, updatedAt, and totalAmount
    app.get('/admin/debug-completed-bookings', async (req, res) => {
        const Booking = require('./models/Booking');
        const bookings = await Booking.find({ status: 'completed' }, 'provider updatedAt pricing.totalAmount');
        res.json(bookings);
    });

    // DEBUG: Print a sample completed booking document
    app.get('/admin/debug-booking', async (req, res) => {
        const Booking = require('./models/Booking');
        const booking = await Booking.findOne({ status: 'completed' });
        res.json(booking);
    });

// Error handling middleware

// Serve admin providers page
app.get('/admin/providers', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'providers.html'));
});


// Serve admin users page
app.get('/admin/users', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'users.html'));
});

// Serve admin dashboard page
app.get('/admin/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'dashboard.html'));
});

// Serve user profile page (update profile)
app.get('/user/profile', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'user', 'dashboard.html'));
});

// Serve admin providers page
app.get('/admin/providers', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin', 'providers.html'));
});

app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Database connection
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fixitnow');
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error('Database connection error:', error);
        process.exit(1);
    }
};

// Connect to database
connectDB();

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
    console.log(`Error: ${err.message}`);
    server.close(() => {
        process.exit(1);
    });
});

// Serve user bookings page
app.get('/user/bookings.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'user', 'bookings.html'));
});

module.exports = app;