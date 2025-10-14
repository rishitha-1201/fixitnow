const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Booking = require('./models/Booking');
const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/fixitnow');

async function testApiResponse() {
    try {
        // Find John Smith provider
        const johnSmith = await User.findOne({ firstName: 'John', lastName: 'Smith', role: 'provider' });
        console.log('👤 Found John Smith:', johnSmith._id);
        
        // Manually calculate his earnings like the API does
        const completedBookings = await Booking.find({ 
            provider: johnSmith._id,
            status: 'completed'
        });
        
        console.log(`📊 John's completed bookings: ${completedBookings.length}`);
        
        let totalEarnings = 0;
        completedBookings.forEach(booking => {
            const amount = booking.pricing?.totalAmount || booking.totalAmount || booking.amount || 0;
            console.log(`💰 Booking ${booking._id}: $${amount}`);
            totalEarnings += amount;
        });
        
        console.log(`💰 John's calculated total earnings: $${totalEarnings}`);
        
        // Check what the API endpoint would return
        console.log('\n🔍 Simulating API call for John Smith...');
        
        const providerId = johnSmith._id;
        
        // Get earnings data - same logic as controller
        const earningsBookings = await Booking.find({ 
            provider: providerId,
            status: 'completed'
        });
        
        let apiTotalEarnings = 0;
        earningsBookings.forEach(booking => {
            const amount = booking.pricing?.totalAmount || booking.totalAmount || booking.amount || 0;
            apiTotalEarnings += amount;
        });
        
        console.log(`🔍 API would return: $${apiTotalEarnings}`);
        
    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        mongoose.disconnect();
    }
}

testApiResponse();