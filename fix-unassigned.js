const mongoose = require('mongoose');

async function createUnassigned() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        console.log('✅ Connected to MongoDB');

        // Remove provider from some pending bookings to make them unassigned
        const result = await mongoose.connection.db.collection('bookings').updateMany(
            { 
                status: 'pending',
                provider: { $exists: true }
            },
            { 
                $unset: { provider: 1 }
            }
        );

        console.log('📋 Updated bookings to unassigned:', result.modifiedCount);

        // Verify unassigned bookings exist
        const unassigned = await mongoose.connection.db.collection('bookings').find({
            status: 'pending',
            provider: { $exists: false }
        }).toArray();

        console.log('🎉 Total unassigned bookings:', unassigned.length);

        if (unassigned.length > 0) {
            console.log('📋 Unassigned booking details:');
            unassigned.forEach((booking, i) => {
                console.log(`  ${i+1}. ID: ${booking._id.toString().slice(-6)} | Customer: ${booking.customer} | Service: ${booking.service}`);
            });
        }

        await mongoose.disconnect();
        console.log('✅ Disconnected from MongoDB');

    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

createUnassigned();