const mongoose = require('mongoose');

const Booking = require('./models/Booking');
const User = require('./models/User');
const Service = require('./models/Service');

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

async function checkPendingRequests() {
    try {
        await connectDB();
        
        console.log('🔍 Checking for pending service requests...');
        
        const pendingBookings = await Booking.find({ 
            status: 'pending',
            provider: { $exists: false }
        })
        .populate('customer', 'firstName lastName email')
        .populate('service', 'name description category')
        .sort({ createdAt: -1 });

        console.log(`\n📋 Found ${pendingBookings.length} pending requests without providers:`);
        
        if (pendingBookings.length > 0) {
            pendingBookings.forEach((booking, index) => {
                console.log(`\n${index + 1}. Booking ID: ${booking._id}`);
                console.log(`   Customer: ${booking.customer?.firstName} ${booking.customer?.lastName}`);
                console.log(`   Service: ${booking.service?.name}`);
                console.log(`   Status: ${booking.status}`);
                console.log(`   Provider: ${booking.provider || 'None (available for all providers)'}`);
                console.log(`   Amount: $${booking.pricing?.totalAmount || booking.pricing?.baseAmount || 0}`);
                console.log(`   Created: ${booking.createdAt}`);
            });
        } else {
            console.log('\n🔄 Creating a test pending request for demonstration...');
            
            // Get first customer and service for test booking
            const customer = await User.findOne({ role: 'user' });
            const service = await Service.findOne();
            
            console.log('Found customer:', customer?.firstName, customer?.lastName);
            console.log('Found service:', service?.name);
            
            if (customer && service) {
                const testBooking = new Booking({
                    customer: customer._id,
                    service: service._id,
                    status: 'pending',
                    // No provider field - this makes it available for all providers
                    scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
                    scheduledTime: '10:00',
                    problem: {
                        title: 'Test Service Request',
                        description: 'Test service request - needs provider to accept'
                    },
                    address: {
                        street: '123 Test Street',
                        city: 'Test City',
                        state: 'TS',
                        zipCode: '12345'
                    },
                    pricing: {
                        baseAmount: 75,
                        totalAmount: 75
                    },
                    urgency: 'normal'
                });
                
                const savedBooking = await testBooking.save();
                console.log('✅ Created test pending request:', savedBooking._id);
                
                // Check again
                const newPending = await Booking.find({ 
                    status: 'pending',
                    provider: { $exists: false }
                })
                .populate('customer', 'firstName lastName')
                .populate('service', 'name');
                
                console.log(`\n📋 Now we have ${newPending.length} pending requests:`);
                newPending.forEach((booking, index) => {
                    console.log(`${index + 1}. ${booking.service?.name} for ${booking.customer?.firstName} ${booking.customer?.lastName} - $${booking.pricing?.totalAmount}`);
                });
            } else {
                console.log('❌ No customer or service found in database');
            }
        }
        
    } catch (error) {
        console.error('❌ Error:', error);
        console.error('❌ Stack:', error.stack);
    } finally {
        await mongoose.disconnect();
        console.log('✅ Disconnected from MongoDB');
    }
}

checkPendingRequests();