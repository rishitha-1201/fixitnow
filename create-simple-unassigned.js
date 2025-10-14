const mongoose = require('mongoose');

async function createSimpleUnassigned() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        console.log('✅ Connected to MongoDB');

        // Direct MongoDB insertion to avoid any middleware
        const result = await mongoose.connection.db.collection('bookings').insertMany([
            {
                bookingId: 'FN' + Math.random().toString().slice(2, 8),
                customer: new mongoose.Types.ObjectId('68d2cb4be1c4452482d0ff81'), // john doe
                service: new mongoose.Types.ObjectId('68ea68bbfed79e759acfb2aa'),  // plumbing
                status: 'pending',
                // Explicitly NO provider field
                scheduledDate: new Date('2025-10-15T10:00:00Z'),
                scheduledTime: '10:00',
                address: {
                    street: '123 Test Street',
                    city: 'Test City',
                    state: 'TC', 
                    zipCode: '12345'
                },
                problem: {
                    title: 'Urgent Plumbing Issue',
                    description: 'Kitchen sink is completely blocked and overflowing.'
                },
                pricing: {
                    baseAmount: 75,
                    totalAmount: 85
                },
                timeline: [{
                    status: 'pending',
                    timestamp: new Date(),
                    note: 'Service request created by customer'
                }],
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                bookingId: 'FN' + Math.random().toString().slice(2, 8),
                customer: new mongoose.Types.ObjectId('68d2cb4be1c4452482d0ff81'),
                service: new mongoose.Types.ObjectId('68ea68bbfed79e759acfb2aa'),
                status: 'pending',
                // Explicitly NO provider field
                scheduledDate: new Date('2025-10-16T14:00:00Z'),
                scheduledTime: '14:00', 
                address: {
                    street: '456 Demo Avenue',
                    city: 'Demo City',
                    state: 'DC',
                    zipCode: '67890'
                },
                problem: {
                    title: 'Bathroom Repair Needed',
                    description: 'Toilet is not flushing properly, needs professional repair.'
                },
                pricing: {
                    baseAmount: 60,
                    totalAmount: 70
                },
                timeline: [{
                    status: 'pending',
                    timestamp: new Date(),
                    note: 'Service request created by customer'  
                }],
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ]);

        console.log('✅ Created', result.insertedCount, 'unassigned bookings');
        console.log('📋 Booking IDs:', Object.values(result.insertedIds).map(id => id.toString().slice(-6)));

        // Verify they are truly unassigned
        const verify = await mongoose.connection.db.collection('bookings').find({
            status: 'pending',
            provider: { $exists: false }
        }).toArray();

        console.log('🎉 Verified unassigned bookings:', verify.length);

        await mongoose.disconnect();
        console.log('✅ Disconnected');

    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

createSimpleUnassigned();