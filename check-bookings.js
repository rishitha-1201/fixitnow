const mongoose = require('mongoose');
const Booking = require('./models/Booking');
const User = require('./models/User');
const Service = require('./models/Service');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
    checkBookings();
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

async function checkBookings() {
    try {
        // Find the provider user
        const provider = await User.findOne({ role: 'provider' });
        if (!provider) {
            console.log('❌ No provider found');
            return;
        }
        
        console.log('✅ Provider found:', provider.firstName, provider.lastName);
        
        // Check all bookings for this provider
        const allBookings = await Booking.find({ provider: provider._id })
            .populate('customer', 'firstName lastName')
            .populate('service', 'name')
            .sort('-createdAt');
            
        console.log('\n📋 All provider bookings:');
        allBookings.forEach((booking, index) => {
            console.log(`${index + 1}. ${booking.service?.name || 'Unknown Service'}`);
            console.log(`   Status: ${booking.status}`);
            console.log(`   Customer: ${booking.customer?.firstName} ${booking.customer?.lastName}`);
            console.log(`   Amount: $${booking.pricing?.totalAmount || 0}`);
            console.log(`   Created: ${booking.createdAt}`);
            console.log('');
        });
        
        // Check confirmed bookings that can be completed
        const confirmedBookings = await Booking.find({ 
            provider: provider._id,
            status: 'confirmed'
        });
        
        console.log(`\n✅ Confirmed bookings (can be completed): ${confirmedBookings.length}`);
        
        // Check completed bookings
        const completedBookings = await Booking.find({ 
            provider: provider._id,
            status: 'completed'
        });
        
        console.log(`🎉 Completed bookings: ${completedBookings.length}`);
        
        // Calculate total earnings
        const totalEarnings = completedBookings.reduce((sum, booking) => {
            return sum + (booking.pricing?.totalAmount || 0);
        }, 0);
        
        console.log(`💰 Total earnings from completed bookings: $${totalEarnings}`);
        
        // If no confirmed bookings, create one
        if (confirmedBookings.length === 0 && allBookings.length > 0) {
            console.log('\n🔄 Converting first booking to confirmed status...');
            const firstBooking = allBookings[0];
            firstBooking.status = 'confirmed';
            firstBooking.provider = provider._id;
            await firstBooking.save();
            console.log('✅ Booking updated to confirmed status');
        }
        
    } catch (error) {
        console.error('Error checking bookings:', error);
    } finally {
        mongoose.disconnect();
    }
}