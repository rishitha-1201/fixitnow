const mongoose = require('mongoose');
const Booking = require('./models/Booking');

async function testPendingBookings() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        console.log('Connected to MongoDB');
        
        console.log('Testing the provider bookings API query for pending requests...');
        
        const pendingQuery = {
            status: 'pending',
            $or: [
                { provider: null },
                { provider: { $exists: false } }
            ]
        };
        
        console.log('Query:', JSON.stringify(pendingQuery, null, 2));
        
        const pendingBookings = await Booking.find(pendingQuery)
            .select('_id status provider customer service createdAt')
            .sort('-createdAt');
        
        console.log('Found pending unassigned bookings:', pendingBookings.length);
        
        pendingBookings.forEach((booking, index) => {
            console.log(`${index + 1}. ID: ${booking._id}`);
            console.log(`   Status: ${booking.status}`);
            console.log(`   Provider: ${booking.provider || 'null'}`);
            console.log(`   Customer: ${booking.customer}`);
            console.log(`   Service: ${booking.service}`);
            console.log(`   Created: ${booking.createdAt}`);
            console.log('');
        });
        
        // Also test all pending bookings
        console.log('\n--- All pending bookings (with and without providers) ---');
        const allPendingBookings = await Booking.find({ status: 'pending' })
            .select('_id status provider customer service createdAt')
            .sort('-createdAt');
        
        console.log('All pending bookings:', allPendingBookings.length);
        allPendingBookings.forEach((booking, index) => {
            console.log(`${index + 1}. ID: ${booking._id}, Provider: ${booking.provider || 'null'}, Created: ${booking.createdAt}`);
        });
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

testPendingBookings();