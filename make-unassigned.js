const mongoose = require('mongoose');
const Booking = require('./models/Booking');

async function createUnassignedFromExisting() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        console.log('✅ Connected to MongoDB');

        // Find some assigned pending bookings and make them unassigned
        const assignedPending = await Booking.find({ 
            status: 'pending',
            provider: { $exists: true }
        }).limit(3);

        console.log('📋 Found', assignedPending.length, 'assigned pending bookings');

        if (assignedPending.length === 0) {
            console.log('❌ No assigned pending bookings found to convert');
            process.exit(1);
        }

        // Remove provider from 3 bookings to make them unassigned
        const updates = await Booking.updateMany(
            { _id: { $in: assignedPending.map(b => b._id) } },
            { $unset: { provider: 1 } }
        );

        console.log('✅ Updated', updates.modifiedCount, 'bookings to unassigned');

        // Verify the changes
        const nowUnassigned = await Booking.find({
            status: 'pending',
            $or: [
                { provider: null },
                { provider: { $exists: false } }
            ]
        });

        console.log('🎉 Now have', nowUnassigned.length, 'unassigned pending bookings');
        
        nowUnassigned.forEach((booking, index) => {
            console.log(`  ${index + 1}. ID: ${booking._id.toString().slice(-6)} - Status: ${booking.status}`);
        });

        await mongoose.disconnect();
        console.log('✅ Disconnected from MongoDB');

    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

createUnassignedFromExisting();