const mongoose = require('mongoose');
const Booking = require('./models/Booking');
const User = require('./models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

async function debugEarnings() {
    try {
        console.log('🔍 Debugging earnings calculation...');
        
        // Find all providers
        const providers = await User.find({ role: 'provider' }).select('_id firstName lastName email');
        console.log('👥 Found providers:', providers.length);
        
        for (const provider of providers) {
            console.log(`\n🏢 Provider: ${provider.firstName} ${provider.lastName} (${provider._id})`);
            
            // Find all bookings for this provider
            const allBookings = await Booking.find({ provider: provider._id });
            console.log(`📋 Total bookings: ${allBookings.length}`);
            
            // Find completed bookings
            const completedBookings = await Booking.find({ 
                provider: provider._id,
                status: 'completed'
            });
            console.log(`✅ Completed bookings: ${completedBookings.length}`);
            
            // Check each completed booking's pricing structure
            let totalEarnings = 0;
            completedBookings.forEach((booking, index) => {
                console.log(`  📊 Booking ${index + 1}:`);
                console.log(`    - ID: ${booking._id}`);
                console.log(`    - Status: ${booking.status}`);
                console.log(`    - Pricing object:`, booking.pricing);
                console.log(`    - TotalAmount:`, booking.totalAmount);
                console.log(`    - Amount:`, booking.amount);
                
                const amount = booking.pricing?.totalAmount || booking.totalAmount || booking.amount || 0;
                console.log(`    - Calculated amount: $${amount}`);
                totalEarnings += amount;
            });
            
            console.log(`💰 Total calculated earnings for ${provider.firstName}: $${totalEarnings}`);
            
            // Check bookings by status
            console.log('\n📈 Bookings by status:');
            const statuses = await Booking.aggregate([
                { $match: { provider: provider._id } },
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]);
            statuses.forEach(stat => {
                console.log(`  - ${stat._id}: ${stat.count}`);
            });
        }
        
    } catch (error) {
        console.error('❌ Error debugging earnings:', error);
    } finally {
        mongoose.disconnect();
    }
}

debugEarnings();