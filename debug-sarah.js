const mongoose = require('mongoose');
const User = require('./models/User');
const Service = require('./models/Service');
const Booking = require('./models/Booking');

async function debugSarah() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        
        // Find Sarah
        const sarahUser = await User.findOne({ email: 'sarah.user@fixitnow.com' });
        console.log('👤 Sarah user ID:', sarahUser?._id);
        
        // Find her recent bookings
        const sarahBookings = await Booking.find({ customer: sarahUser?._id })
            .populate('provider', 'firstName lastName email phone')
            .sort({ createdAt: -1 })
            .limit(5);
        
        console.log('\n📋 Sarah\'s recent bookings:');
        sarahBookings.forEach((booking, i) => {
            console.log(`${i+1}. Status: ${booking.status}`);
            console.log(`   Created: ${booking.createdAt}`);
            console.log(`   Provider: ${booking.provider?.firstName} ${booking.provider?.lastName}`);
            console.log(`   Provider Email: ${booking.provider?.email}`);
            console.log('   ---');
        });
        
        // Check if there are any pending bookings being auto-accepted
        const pendingBookings = await Booking.find({ 
            customer: sarahUser?._id,
            status: 'pending'
        });
        console.log('\n⏳ Sarah\'s pending bookings:', pendingBookings.length);
        
        const confirmedBookings = await Booking.find({ 
            customer: sarahUser?._id,
            status: 'confirmed'
        });
        console.log('✅ Sarah\'s confirmed bookings:', confirmedBookings.length);
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

debugSarah();