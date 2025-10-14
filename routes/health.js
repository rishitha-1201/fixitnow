const express = require('express');
const User = require('../models/User');
const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'API is running successfully',
        timestamp: new Date().toISOString()
    });
});

// Database health check
router.get('/health/db', async (req, res) => {
    try {
        // Try to count users to test database connection
        const userCount = await User.countDocuments();
        res.json({ 
            status: 'OK', 
            message: `Database connected successfully. Users: ${userCount}`,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ 
            status: 'ERROR', 
            message: 'Database connection failed: ' + error.message 
        });
    }
});

module.exports = router;