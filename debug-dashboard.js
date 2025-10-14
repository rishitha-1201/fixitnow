const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
    testDashboardDirectly();
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

async function testDashboardDirectly() {
    try {
        // Find the provider user
        const provider = await User.findOne({ role: 'provider' });
        if (!provider) {
            console.log('❌ No provider found');
            return;
        }
        
        console.log('✅ Provider found:', provider.firstName, provider.lastName);
        console.log('🆔 Provider ID:', provider._id.toString());
        
        // Generate a valid JWT token
        const token = jwt.sign(
            { 
                _id: provider._id, 
                role: provider.role,
                email: provider.email
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );
        
        console.log('🎫 Generated token length:', token.length);
        
        // Test the controller functions directly
        const { getProviderDashboard } = require('./controllers/providerController');
        
        // Mock request and response objects
        const mockReq = {
            user: {
                _id: provider._id,
                role: provider.role,
                email: provider.email,
                firstName: provider.firstName,
                lastName: provider.lastName
            }
        };
        
        const mockRes = {
            status: (code) => ({
                json: (data) => {
                    console.log('\n📊 Dashboard Controller Response:');
                    console.log('Status Code:', code);
                    console.log('Success:', data.success);
                    if (data.success && data.data && data.data.stats) {
                        console.log('💰 Total Earnings:', data.data.stats.totalEarnings);
                        console.log('📊 Total Jobs:', data.data.stats.totalJobs);
                        console.log('⭐ Average Rating:', data.data.stats.averageRating);
                        console.log('⏳ Pending Requests:', data.data.stats.pendingRequests);
                        console.log('📈 Monthly Earnings:', data.data.stats.monthlyEarnings?.length || 0, 'months');
                        
                        if (data.data.stats.totalEarnings === 0) {
                            console.log('\n🔍 Investigating why earnings are 0...');
                            testEarningsDirectly();
                        }
                    } else {
                        console.log('❌ Error:', data.message);
                    }
                }
            })
        };
        
        console.log('\n🚀 Calling dashboard controller directly...');
        await getProviderDashboard(mockReq, mockRes);
        
    } catch (error) {
        console.error('❌ Error testing dashboard:', error);
    }
}

async function testEarningsDirectly() {
    try {
        const Booking = require('./models/Booking');
        const provider = await User.findOne({ role: 'provider' });
        
        console.log('\n🔍 Direct earnings investigation:');
        
        // Check all bookings for this provider
        const allBookings = await Booking.find({ provider: provider._id });
        console.log('📋 Total bookings for provider:', allBookings.length);
        
        // Check completed bookings
        const completedBookings = await Booking.find({ 
            provider: provider._id,
            status: 'completed'
        });
        console.log('🎉 Completed bookings:', completedBookings.length);
        
        if (completedBookings.length > 0) {
            completedBookings.forEach((booking, index) => {
                console.log(`${index + 1}. Booking ID: ${booking._id}`);
                console.log(`   Status: ${booking.status}`);
                console.log(`   Pricing: ${JSON.stringify(booking.pricing)}`);
                console.log(`   Total Amount: ${booking.pricing?.totalAmount || 'undefined'}`);
                console.log('');
            });
            
            // Manual calculation
            const manualTotal = completedBookings.reduce((sum, booking) => {
                return sum + (booking.pricing?.totalAmount || 0);
            }, 0);
            console.log('🧮 Manual calculation total:', manualTotal);
        }
        
        // Test the aggregation query directly
        const earningsAggregation = await Booking.aggregate([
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
        
        console.log('📊 Aggregation result:', earningsAggregation);
        
    } catch (error) {
        console.error('❌ Error in earnings investigation:', error);
    } finally {
        mongoose.disconnect();
    }
}