const mongoose = require('mongoose');
const Booking = require('./models/Booking');
const User = require('./models/User');

// Test the provider bookings query directly
async function testProviderBookingsQuery() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        console.log('Connected to MongoDB');
        
        // Get the provider ID
        const provider = await User.findOne({ role: 'provider' });
        if (!provider) {
            console.error('❌ No provider found in database');
            return;
        }
        
        console.log('📋 Provider found:', provider.email, '(ID:', provider._id + ')');
        
        // Test the exact query used in the API for pending requests
        console.log('\n🔍 Testing pending requests query...');
        const pendingQuery = {
            status: 'pending',
            $or: [
                { provider: null },
                { provider: { $exists: false } }
            ]
        };
        
        console.log('Query:', JSON.stringify(pendingQuery, null, 2));
        
        const pendingBookings = await Booking.find(pendingQuery)
            .sort('-createdAt');
            
        console.log('📊 Found', pendingBookings.length, 'pending unassigned bookings');
        
        if (pendingBookings.length > 0) {
            console.log('\n📋 Pending bookings details:');
            pendingBookings.forEach((booking, index) => {
                console.log(`${index + 1}. ID: ${booking._id}`);
                console.log(`   Status: ${booking.status}`);
                console.log(`   Provider: ${booking.provider || 'null'}`);
                console.log(`   Customer ID: ${booking.customer}`);
                console.log(`   Service ID: ${booking.service}`);
                console.log(`   Created: ${booking.createdAt}`);
                console.log('');
            });
        } else {
            console.log('❌ No pending unassigned bookings found!');
        }
        
        // Also check all bookings to verify our data
        const allBookings = await Booking.find({}).select('_id status provider createdAt');
        console.log('📊 Total bookings in database:', allBookings.length);
        
        const statusCounts = {};
        allBookings.forEach(booking => {
            const status = booking.status;
            const hasProvider = booking.provider !== null;
            const key = `${status}_${hasProvider ? 'assigned' : 'unassigned'}`;
            statusCounts[key] = (statusCounts[key] || 0) + 1;
        });
        
        console.log('\n📊 Booking status breakdown:');
        Object.keys(statusCounts).forEach(key => {
            console.log(`  ${key}: ${statusCounts[key]}`);
        });
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

testProviderBookingsQuery();