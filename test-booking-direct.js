const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

// Test booking creation directly
async function testDirectBooking() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fixitnow');
        console.log('✅ Connected to MongoDB');

        // Import models
        const User = require('./models/User');
        const Service = require('./models/Service');
        const Booking = require('./models/Booking');

        // Find or create test user
        let user = await User.findOne({ email: 'test@fixitnow.com' });
        if (!user) {
            user = new User({
                firstName: 'Test',
                lastName: 'User',
                email: 'test@fixitnow.com',
                password: 'password123',
                phone: '1234567890'
            });
            await user.save();
            console.log('✅ Created test user');
        } else {
            console.log('✅ Found test user');
        }

        // Find a service
        const service = await Service.findOne();
        if (!service) {
            console.log('❌ No services found');
            return;
        }
        console.log('✅ Found service:', service.name);

        // Find or create provider
        let provider = await User.findOne({ role: 'provider' });
        if (!provider) {
            provider = new User({
                firstName: 'Test',
                lastName: 'Provider',
                email: 'provider@fixitnow.com',
                password: 'password123',
                phone: '0987654321',
                role: 'provider'
            });
            await provider.save();
            console.log('✅ Created test provider');
        } else {
            console.log('✅ Found provider');
        }

        // Create booking data
        const bookingData = {
            customer: user._id,
            service: service._id,
            provider: provider._id,
            scheduledDate: new Date('2025-09-26'),
            scheduledTime: '10:00',
            address: {
                street: '123 Main Street',
                city: 'Anytown',
                state: 'State',
                zipCode: '12345'
            },
            problem: {
                title: 'Service Request',
                description: 'Test booking - need help with service'
            },
            pricing: {
                baseAmount: 100,
                totalAmount: 100,
                paymentMethod: 'cash'
            },
            status: 'pending'
        };

        console.log('📝 Creating booking with data:', JSON.stringify(bookingData, null, 2));

        // Create booking
        const booking = new Booking(bookingData);
        await booking.save();

        console.log('✅ Booking created successfully!');
        console.log('📋 Booking ID:', booking.bookingId);
        console.log('📋 MongoDB ID:', booking._id);

    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.name === 'ValidationError') {
            console.error('🔍 Validation errors:');
            Object.keys(error.errors).forEach(key => {
                console.error(`  - ${key}: ${error.errors[key].message}`);
            });
        }
    } finally {
        await mongoose.disconnect();
        console.log('✅ Disconnected from MongoDB');
    }
}

testDirectBooking();