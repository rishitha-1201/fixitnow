const mongoose = require('mongoose');
const Booking = require('./models/Booking');
const User = require('./models/User');
const Service = require('./models/Service');
require('dotenv').config();

async function seedBookings() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fixitnow');
        console.log('Connected to MongoDB');

        // Find users and services
        const customer = await User.findOne({ role: 'user' });
        const provider = await User.findOne({ role: 'provider' });
        const services = await Service.find().limit(3);

        if (!customer || !provider || services.length === 0) {
            console.log('Need customer, provider, and services in database first');
            process.exit(1);
        }

        // Clear existing bookings for this customer
        await Booking.deleteMany({ customer: customer._id });
        console.log('Cleared existing bookings for user');

        // Create sample bookings with proper schema
        const sampleBookings = [
            {
                bookingId: 'FN000001',
                customer: customer._id,
                service: services[0]._id,
                provider: services[0].provider,
                scheduledDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
                scheduledTime: '10:00',
                address: {
                    street: '123 Main Street',
                    city: 'New York',
                    state: 'NY',
                    zipCode: '10001',
                    landmarks: 'Near Central Park'
                },
                problem: {
                    title: 'Kitchen Sink Repair',
                    description: 'The kitchen sink is leaking and needs immediate repair. Water is dripping constantly from the faucet.',
                    urgency: 'high'
                },
                pricing: {
                    baseAmount: 150,
                    totalAmount: 150,
                    paymentMethod: 'card'
                },
                status: 'pending'
            },
            {
                bookingId: 'FN000002',
                customer: customer._id,
                service: services[1]._id,
                provider: services[1].provider,
                scheduledDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
                scheduledTime: '14:00',
                address: {
                    street: '456 Oak Avenue',
                    city: 'New York',
                    state: 'NY',
                    zipCode: '10002',
                    landmarks: 'Opposite the school'
                },
                problem: {
                    title: 'Electrical Outlet Installation',
                    description: 'Need to install additional electrical outlets in the home office for new equipment.',
                    urgency: 'medium'
                },
                pricing: {
                    baseAmount: 120,
                    totalAmount: 120,
                    paymentMethod: 'cash'
                },
                status: 'completed',
                rating: {
                    customerRating: {
                        rating: 5,
                        review: 'Excellent service! Professional and quick work.',
                        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
                    }
                }
            },
            {
                bookingId: 'FN000003',
                customer: customer._id,
                service: services[2]._id,
                provider: services[2].provider,
                scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
                scheduledTime: '09:00',
                address: {
                    street: '789 Pine Road',
                    city: 'New York',
                    state: 'NY',
                    zipCode: '10003',
                    landmarks: 'Near the shopping mall'
                },
                problem: {
                    title: 'Interior Painting',
                    description: 'Interior painting needed for living room and bedroom. Two coats required.',
                    urgency: 'low'
                },
                pricing: {
                    baseAmount: 200,
                    totalAmount: 200,
                    paymentMethod: 'cash'
                },
                status: 'confirmed'
            }
        ];

        // Insert sample bookings
        const insertedBookings = await Booking.insertMany(sampleBookings);
        console.log(`Inserted ${insertedBookings.length} sample bookings`);

        console.log('Sample bookings created successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding bookings:', error);
        process.exit(1);
    }
}

seedBookings();