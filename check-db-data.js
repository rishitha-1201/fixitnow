const mongoose = require('mongoose');
const User = require('./models/User');
const Booking = require('./models/Booking');

mongoose.connect('mongodb://localhost:27017/fixitnow');

async function checkData() {
  try {
    console.log('🔍 Checking provider user...');
    const provider = await User.findOne({ email: 'john.provider@fixitnow.com' });
    console.log('👤 Provider found:', !!provider);
    if (provider) {
      console.log('👤 Provider ID:', provider._id.toString());
      console.log('👤 Provider type:', provider.userType);
    }
    
    console.log('\n📋 Checking bookings...');
    const bookings = await Booking.find({}).lean();
    console.log('📋 Total bookings:', bookings.length);
    
    bookings.forEach((booking, i) => {
      console.log(`📋 Booking ${i+1}:`);
      console.log('   ID:', booking._id.toString().slice(-6));
      console.log('   Status:', booking.status);
      console.log('   Provider:', booking.provider ? booking.provider.toString() : 'null');
    });
    
    console.log('\n🔍 Checking specifically for confirmed bookings...');
    const confirmedBookings = await Booking.find({ status: 'confirmed' }).lean();
    console.log('📋 Confirmed bookings:', confirmedBookings.length);
    
    confirmedBookings.forEach((booking, i) => {
      console.log(`✅ Confirmed Booking ${i+1}:`);
      console.log('   ID:', booking._id.toString());
      console.log('   Status:', booking.status);
      console.log('   Provider:', booking.provider ? booking.provider.toString() : 'null');
    });
    
    mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error:', error);
    mongoose.connection.close();
  }
}

checkData();