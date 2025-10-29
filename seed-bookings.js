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
        // Find customer, providers, and services
        const customer = await User.findOne({ role: 'user' });
        const providers = await User.find({ role: 'provider' }).limit(2);
        const services = await Service.find().limit(3);

        if (!customer || providers.length < 2 || services.length === 0) {
            console.log('Need customer, at least two providers, and services in database first');
            process.exit(1);
        }

        // Clear existing bookings for this customer
        await Booking.deleteMany({ customer: customer._id });
        console.log('Cleared existing bookings for user');

        // Create test bookings with two providers and completed status
        const sampleBookings = [
            {
                bookingId: 'FN000101',
                customer: customer._id,
                service: services[0]._id,
                provider: providers[0]._id,
                scheduledDate: new Date('2025-10-27'),
                scheduledTime: '10:00',
                address: {
                    street: '123 Main Street',
                    city: 'New York',
                    state: 'NY',
                    zipCode: '10001',
                    landmarks: 'Near Central Park'
                },
                problem: {
                    title: 'Service Required',
                    description: 'Routine service booking for earnings test.',
                    urgency: 'medium'
                },
                pricing: { baseAmount: 100, totalAmount: 120, paymentMethod: 'card' },
                status: 'completed',
                createdAt: new Date('2025-10-27')
            },
            {
                bookingId: 'FN000102',
                customer: customer._id,
                service: services[1]._id,
                provider: providers[1]._id,
                scheduledDate: new Date('2025-10-27'),
                scheduledTime: '14:00',
                address: {
                    street: '456 Oak Avenue',
                    city: 'New York',
                    state: 'NY',
                    zipCode: '10002',
                    landmarks: 'Opposite the school'
                },
                problem: {
                    title: 'Service Required',
                    description: 'Routine service booking for earnings test.',
                    urgency: 'medium'
                },
                pricing: { baseAmount: 80, totalAmount: 95, paymentMethod: 'cash' },
                status: 'completed',
                createdAt: new Date('2025-10-27')
            },
            {
                bookingId: 'FN000103',
                customer: customer._id,
                service: services[2]._id,
                provider: providers[0]._id,
                scheduledDate: new Date('2025-10-26'),
                scheduledTime: '09:00',
                address: {
                    street: '789 Pine Road',
                    city: 'New York',
                    state: 'NY',
                    zipCode: '10003',
                    landmarks: 'Near the shopping mall'
                },
                problem: {
                    title: 'Service Required',
                    description: 'Routine service booking for earnings test.',
                    urgency: 'medium'
                },
                pricing: { baseAmount: 90, totalAmount: 110, paymentMethod: 'cash' },
                status: 'completed',
                createdAt: new Date('2025-10-26')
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