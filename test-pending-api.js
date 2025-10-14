const mongoose = require('mongoose');

// Connect to MongoDB
async function connectDB() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Connected to MongoDB');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        throw error;
    }
}

const Booking = require('./models/Booking');
const User = require('./models/User');
const Service = require('./models/Service');

async function testAPIEndpoint() {
    try {
        await connectDB();
        
        console.log('🔍 Testing provider API endpoint for pending requests...\n');
        
        // Simulate what the API endpoint does
        // GET /api/providers/bookings?status=pending&limit=4
        
        const pendingRequests = await Booking.find({ 
            status: 'pending',
            provider: { $exists: false }
        })
        .populate('customer', 'firstName lastName email')
        .populate('service', 'name description category')
        .limit(4)
        .sort({ createdAt: -1 });

        console.log(`📊 API would return ${pendingRequests.length} pending requests:`);
        
        if (pendingRequests.length > 0) {
            pendingRequests.forEach((booking, index) => {
                const customerName = `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim();
                const serviceName = booking.service?.name || 'Unknown Service';
                const amount = booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0;
                const urgency = booking.urgency || 'normal';
                
                console.log(`\n${index + 1}. ${serviceName}`);
                console.log(`   Customer: ${customerName}`);
                console.log(`   Amount: $${amount}`);
                console.log(`   Urgency: ${urgency}`);
                console.log(`   Scheduled: ${booking.scheduledDate?.toLocaleDateString()} at ${booking.scheduledTime}`);
                console.log(`   Problem: ${booking.problem?.title}`);
                console.log(`   ID: ${booking._id}`);
            });
        } else {
            console.log('\n📭 No pending requests found.');
        }
        
        console.log('\n✅ This is the data that should appear in the "Recent Job Requests" section!');
        
    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('\n🔚 Disconnected from MongoDB');
    }
}

testAPIEndpoint();