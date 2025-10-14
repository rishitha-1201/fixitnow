const mongoose = require('mongoose');
const Booking = require('./models/Booking');
const Service = require('./models/Service');
const User = require('./models/User');

async function createUnassignedBookings() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        console.log('✅ Connected to MongoDB');

        // Find a customer and a service to create bookings with
        const customer = await User.findOne({ role: 'user' });
        const service = await Service.findOne();

        if (!customer || !service) {
            console.log('❌ Need at least one customer and one service');
            process.exit(1);
        }

        console.log('👤 Found customer:', customer.firstName, customer.lastName);
        console.log('🔧 Found service:', service.name);

        // Create 3 unassigned pending bookings
        const bookingsToCreate = [
            {
                customer: customer._id,
                service: service._id,
                status: 'pending',
                // Don't set provider - this makes it unassigned
                scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
                scheduledTime: '10:00',
                address: {
                    street: '123 Test St',
                    city: 'Test City',
                    state: 'TS',
                    zipCode: '12345'
                },
                problem: {
                    title: 'Kitchen Sink Leak',
                    description: 'Water is leaking from under the kitchen sink. Need urgent plumbing repair.'
                },
                pricing: {
                    baseAmount: 50,
                    totalAmount: 60
                },
                timeline: [{
                    status: 'pending',
                    timestamp: new Date(),
                    note: 'Booking created and awaiting provider assignment'
                }]
            },
            {
                customer: customer._id,
                service: service._id,
                status: 'pending',
                // Don't set provider - this makes it unassigned
                scheduledDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
                scheduledTime: '14:30',
                address: {
                    street: '456 Demo Ave',
                    city: 'Demo City',
                    state: 'DC',
                    zipCode: '67890'
                },
                problem: {
                    title: 'Bathroom Pipe Repair',
                    description: 'Pipe burst in bathroom needs immediate attention. Water damage risk.'
                },
                pricing: {
                    baseAmount: 75,
                    totalAmount: 90
                },
                timeline: [{
                    status: 'pending',
                    timestamp: new Date(),
                    note: 'Booking created and awaiting provider assignment'
                }]
            },
            {
                customer: customer._id,
                service: service._id,
                status: 'pending',
                // Don't set provider - this makes it unassigned
                scheduledDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), // 4 days from now
                scheduledTime: '16:00',
                address: {
                    street: '789 Sample Rd',
                    city: 'Sample Town',
                    state: 'ST',
                    zipCode: '54321'
                },
                problem: {
                    title: 'Drain Clog Removal',
                    description: 'Main drain is completely blocked. Need professional drain cleaning service.'
                },
                pricing: {
                    baseAmount: 100,
                    totalAmount: 120
                },
                timeline: [{
                    status: 'pending',
                    timestamp: new Date(),
                    note: 'Booking created and awaiting provider assignment'
                }]
            }
        ];

        // Create the bookings one by one to avoid duplicate bookingId issues
        const createdBookings = [];
        for (let i = 0; i < bookingsToCreate.length; i++) {
            try {
                const booking = new Booking(bookingsToCreate[i]);
                const savedBooking = await booking.save();
                createdBookings.push(savedBooking);
                console.log(`✅ Created booking ${i + 1}:`, savedBooking._id.toString().slice(-6));
            } catch (error) {
                console.log(`⚠️ Skipping booking ${i + 1} (might already exist):`, error.message);
            }
        }
        
        console.log('✅ Created', createdBookings.length, 'unassigned pending bookings:');
        createdBookings.forEach((booking, index) => {
            console.log(`  ${index + 1}. ID: ${booking._id.toString().slice(-6)} - Status: ${booking.status} - Provider: ${booking.provider || 'UNASSIGNED'}`);
        });

        // Verify the bookings were created correctly
        const pendingUnassigned = await Booking.find({
            status: 'pending',
            $or: [
                { provider: null },
                { provider: { $exists: false } }
            ]
        });

        console.log(`🎉 Total unassigned pending bookings now: ${pendingUnassigned.length}`);
        
        await mongoose.disconnect();
        console.log('✅ Disconnected from MongoDB');

    } catch (error) {
        console.error('❌ Error creating unassigned bookings:', error);
        process.exit(1);
    }
}

createUnassignedBookings();