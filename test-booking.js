const mongoose = require('mongoose');
const User = require('./models/User');
const Service = require('./models/Service');
const Booking = require('./models/Booking');

async function testBookingCreation() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow');
        
        // Find Sarah and get a service
        const sarah = await User.findOne({ email: 'sarah.user@fixitnow.com' });
        const service = await Service.findOne();
        const provider = await User.findOne({ role: 'provider' });
        
        console.log('🧪 Testing booking creation...');
        console.log('👤 Customer:', sarah.firstName, sarah.lastName);
        console.log('🔧 Service:', service?.title);
        console.log('👨‍🔧 Provider:', provider?.firstName, provider?.lastName);
        
        // Create a booking directly to see what happens
        const bookingData = {
            customer: sarah._id,
            service: service._id,
            provider: provider._id,
            scheduledDate: new Date('2025-10-05'),
            scheduledTime: '10:00',
            address: {
                street: '123 Test Street',
                city: 'Test City',
                state: 'TS',
                zipCode: '12345'
            },
            problem: {
                title: 'Test Service Request',
                description: 'This is a test booking to check auto-acceptance'
            },
            pricing: {
                baseAmount: 100,
                totalAmount: 100,
                paymentMethod: 'cash'
            },
            status: 'pending'
        };
        
        console.log('\n📝 Creating booking with status:', bookingData.status);
        
        const booking = new Booking(bookingData);
        await booking.save();
        
        console.log('✅ Booking created!');
        console.log('📊 Status after save:', booking.status);
        console.log('🆔 Booking ID:', booking._id);
        
        // Wait a moment and check if status changed
        setTimeout(async () => {
            const refreshedBooking = await Booking.findById(booking._id);
            console.log('\n🔄 Status after 2 seconds:', refreshedBooking.status);
            
            // Clean up - delete the test booking
            await Booking.findByIdAndDelete(booking._id);
            console.log('🗑️ Test booking deleted');
            
            process.exit(0);
        }, 2000);
        
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

testBookingCreation();