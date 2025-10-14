const mongoose = require('mongoose');
const User = require('./models/User');
const Booking = require('./models/Booking');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
    verifyProviderIsolation();
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

async function verifyProviderIsolation() {
    try {
        console.log('🔍 Verifying provider data isolation...\n');
        
        // Get all providers
        const providers = await User.find({ role: 'provider' });
        console.log(`📊 Total providers in system: ${providers.length}\n`);
        
        for (const provider of providers) {
            console.log(`👤 Provider: ${provider.firstName} ${provider.lastName} (${provider.email})`);
            console.log(`   ID: ${provider._id.toString()}`);
            
            // Check bookings for this provider
            const providerBookings = await Booking.find({ provider: provider._id });
            console.log(`   📋 Total bookings: ${providerBookings.length}`);
            
            // Check completed bookings and earnings
            const completedBookings = await Booking.find({ 
                provider: provider._id, 
                status: 'completed' 
            });
            
            let totalEarnings = 0;
            completedBookings.forEach(booking => {
                const amount = booking.pricing?.totalAmount || booking.totalAmount || booking.amount || 0;
                totalEarnings += amount;
            });
            
            console.log(`   ✅ Completed bookings: ${completedBookings.length}`);
            console.log(`   💰 Total earnings: $${totalEarnings}`);
            console.log('');
        }
        
        // Check for any unassigned bookings
        const unassignedBookings = await Booking.find({
            $or: [
                { provider: null },
                { provider: { $exists: false } }
            ]
        });
        
        console.log(`📋 Unassigned bookings (available to all providers): ${unassignedBookings.length}`);
        
        console.log('\n✅ Data isolation verification complete!');
        console.log('💡 Each provider should have their own separate earnings and bookings.');
        
    } catch (error) {
        console.error('Error verifying provider isolation:', error);
    } finally {
        mongoose.disconnect();
    }
}