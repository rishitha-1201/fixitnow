const mongoose = require('mongoose');
const Booking = require('./models/Booking');
const Service = require('./models/Service');
const User = require('./models/User');

async function createTestBooking() {
    try {
        console.log('Starting test booking creation...');
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        console.log('Connected to MongoDB');
        
        // Get a user (customer)
        const customer = await User.findOne({ role: 'user' });
        console.log('Customer found:', customer.email);
        
        // Get a service
        const service = await Service.findOne();
        console.log('Service found:', service.name || service.title);
        
        // Create a new pending booking without a provider
        const bookingData = {
            customer: customer._id,
            service: service._id,
            provider: null, // This should make it show up in pending requests
            scheduledDate: new Date('2025-10-13'),
            scheduledTime: '10:00',
            address: {
                street: '123 Test Street',
                city: 'Test City',
                state: 'Test State',
                zipCode: '12345'
            },
            problem: {
                title: 'Test Service Request',
                description: 'This is a test booking to check if it shows up in provider dashboard'
            },
            pricing: {
                baseAmount: 100,
                totalAmount: 100,
                paymentMethod: 'cash'
            },
            status: 'pending'
        };
        
        console.log('Creating booking with data:', JSON.stringify(bookingData, null, 2));
        
        const booking = new Booking(bookingData);
        await booking.save();
        
        console.log('✅ Test booking created successfully with ID:', booking._id);
        console.log('   Customer:', customer.email);
        console.log('   Service:', service.name || service.title);
        console.log('   Status:', booking.status);
        console.log('   Provider:', booking.provider || 'null');
        console.log('   Created:', booking.createdAt);
        
        // Now verify it shows up in the query
        const pendingBookings = await Booking.find({
            status: 'pending',
            $or: [
                { provider: null },
                { provider: { $exists: false } }
            ]
        });
        
        console.log('\n📋 Total pending unassigned bookings after creation:', pendingBookings.length);
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    }
}

createTestBooking();