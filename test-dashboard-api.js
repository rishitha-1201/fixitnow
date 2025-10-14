const mongoose = require('mongoose');
const User = require('./models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
    testDashboardAPI();
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

async function testDashboardAPI() {
    try {
        // Find the provider user
        const provider = await User.findOne({ role: 'provider' });
        if (!provider) {
            console.log('❌ No provider found');
            return;
        }
        
        console.log('✅ Provider found:', provider.firstName, provider.lastName);
        console.log('🆔 Provider ID:', provider._id.toString());
        
        // Get the user's token for API calls
        const jwt = require('jsonwebtoken');
        const token = jwt.sign(
            { _id: provider._id, role: provider.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '1h' }
        );
        
        console.log('🎫 Generated token for API test');

        // Test the earnings calculation directly
        const Booking = require('./models/Booking');
        
        // Get earnings data using the same logic as the API
        const earningsData = await Booking.aggregate([
            { 
                $match: { 
                    provider: provider._id,
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    totalEarnings: { $sum: '$pricing.totalAmount' },
                    totalJobs: { $sum: 1 }
                }
            }
        ]);

        console.log('\n📊 Direct Database Query Results:');
        console.log('Earnings Data:', earningsData);
        
        if (earningsData.length > 0) {
            console.log('Total Earnings:', earningsData[0].totalEarnings);
            console.log('Total Jobs:', earningsData[0].totalJobs);
        } else {
            console.log('No completed bookings found for provider');
        }
        
    } catch (error) {
        console.error('Error testing dashboard API:', error);
    } finally {
        mongoose.disconnect();
    }
}