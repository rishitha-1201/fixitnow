const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Service = require('./models/Service');
const Booking = require('./models/Booking');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow')
  .then(() => console.log('MongoDB Connected for demo setup'))
  .catch(err => console.log('MongoDB connection error:', err));

async function createDemoData() {
  try {
    console.log('🚀 Creating demo data...\n');

    // Clear existing demo users to fix password hashing issue
    await User.deleteMany({ 
      email: { 
        $in: ['john.provider@fixitnow.com', 'sarah.user@fixitnow.com', 'admin@fixitnow.com'] 
      } 
    });
    console.log('🧹 Cleared existing demo users');

    // 1. Create Service Provider
    console.log('👨‍🔧 Creating Service Provider...');
    const serviceProvider = new User({
      firstName: 'John',
      lastName: 'Smith',
      email: 'john.provider@fixitnow.com',
      password: 'provider123', // Let the model's pre-save hook hash this
      phone: '15550123',
      role: 'provider',
      address: {
        street: '123 Main Street',
        city: 'Anytown',
        state: 'ST',
        zipCode: '12345'
      },
      bio: 'Professional handyman with 10+ years of experience. I specialize in home repairs, electrical work, and plumbing.',
      profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      isActive: true,
      rating: 4.8,
      completedJobs: 127
    });
    const savedProvider = await serviceProvider.save();
    console.log('✅ Service Provider created:', savedProvider.firstName + ' ' + savedProvider.lastName);

    // 2. Create Regular User
    console.log('\n👤 Creating Regular User...');
    const regularUser = new User({
      firstName: 'Sarah',
      lastName: 'Johnson',
      email: 'sarah.user@fixitnow.com',
      password: 'user123', // Let the model's pre-save hook hash this
      phone: '15550456',
      role: 'user',
      address: {
        street: '456 Oak Avenue',
        city: 'Anytown',
        state: 'ST',
        zipCode: '12345'
      },
      profileImage: 'https://images.unsplash.com/photo-1494790108755-2616b612b8e5?w=150&h=150&fit=crop&crop=face',
      isActive: true
    });
    const savedUser = await regularUser.save();
    console.log('✅ Regular User created:', savedUser.firstName + ' ' + savedUser.lastName);

    // 3. Create Admin User
    console.log('\n👑 Creating Admin User...');
    const adminUser = new User({
      firstName: 'Admin',
      lastName: 'Wilson',
      email: 'admin@fixitnow.com',
      password: 'admin123', // Let the model's pre-save hook hash this
      phone: '15550789',
      role: 'admin',
      address: {
        street: 'FixItNow HQ',
        city: 'Business District',
        state: 'ST',
        zipCode: '12345'
      },
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      isActive: true
    });
    const savedAdmin = await adminUser.save();
    console.log('✅ Admin User created:', savedAdmin.firstName + ' ' + savedAdmin.lastName);

    // 4. Create Services
    console.log('\n🔧 Creating Services...');
    const services = [
      {
        name: 'Plumbing Repair',
        description: 'Complete plumbing services including leak repairs, pipe installation, and fixture replacement. Available 24/7 for emergencies.',
        category: 'plumbing',
        basePrice: 75,
        duration: 120,
        provider: savedProvider._id,
        images: [],
        availability: {
          monday: { available: true, start: '08:00', end: '18:00' },
          tuesday: { available: true, start: '08:00', end: '18:00' },
          wednesday: { available: true, start: '08:00', end: '18:00' },
          thursday: { available: true, start: '08:00', end: '18:00' },
          friday: { available: true, start: '08:00', end: '18:00' },
          saturday: { available: true, start: '09:00', end: '15:00' },
          sunday: { available: false, start: '', end: '' }
        },
        isActive: true
      },
      {
        name: 'Electrical Work',
        description: 'Licensed electrical services including outlet installation, lighting setup, and electrical troubleshooting.',
        category: 'electrical',
        basePrice: 85,
        duration: 90,
        provider: savedProvider._id,
        images: [],
        availability: {
          monday: { available: true, start: '08:00', end: '17:00' },
          tuesday: { available: true, start: '08:00', end: '17:00' },
          wednesday: { available: true, start: '08:00', end: '17:00' },
          thursday: { available: true, start: '08:00', end: '17:00' },
          friday: { available: true, start: '08:00', end: '17:00' },
          saturday: { available: false, start: '', end: '' },
          sunday: { available: false, start: '', end: '' }
        },
        isActive: true
      },
      {
        name: 'Home Cleaning',
        description: 'Professional home cleaning services including deep cleaning, regular maintenance, and move-in/move-out cleaning.',
        category: 'cleaning',
        basePrice: 60,
        duration: 180,
        provider: savedProvider._id,
        images: [],
        availability: {
          monday: { available: true, start: '09:00', end: '16:00' },
          tuesday: { available: true, start: '09:00', end: '16:00' },
          wednesday: { available: true, start: '09:00', end: '16:00' },
          thursday: { available: true, start: '09:00', end: '16:00' },
          friday: { available: true, start: '09:00', end: '16:00' },
          saturday: { available: true, start: '10:00', end: '14:00' },
          sunday: { available: false, start: '', end: '' }
        },
        isActive: true
      }
    ];

    const savedServices = await Service.insertMany(services);
    console.log(`✅ Created ${savedServices.length} services`);

    // 5. Create a Sample Booking (unassigned - requires provider acceptance)
    console.log('\n📅 Creating Sample Booking (unassigned)...');
    const sampleBooking = new Booking({
      bookingId: 'BOOK-' + Date.now(),
      customer: savedUser._id,
      provider: null, // No provider assigned - requires manual acceptance
      service: savedServices[0]._id, // Plumbing service
      scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      scheduledTime: '10:00',
      address: {
        street: savedUser.address.street,
        city: savedUser.address.city,
        state: savedUser.address.state,
        zipCode: savedUser.address.zipCode
      },
      problem: {
        title: 'Kitchen Sink Leak',
        description: 'Kitchen sink is leaking and needs immediate repair. Water is dripping constantly from the faucet.',
        urgency: 'medium'
      },
      pricing: {
        baseAmount: 75,
        totalAmount: 75
      },
      status: 'pending'
    });
    const savedBooking = await sampleBooking.save();
    console.log('✅ Sample booking created');

    // Summary
    console.log('\n🎉 Demo data created successfully!\n');
    console.log('📋 Account Details:');
    console.log('==================');
    console.log('👤 Regular User:');
    console.log('   Email: sarah.user@fixitnow.com');
    console.log('   Password: user123');
    console.log('   Dashboard: http://localhost:3000/user-dashboard.html');
    
    console.log('\n👨‍🔧 Service Provider:');
    console.log('   Email: john.provider@fixitnow.com');
    console.log('   Password: provider123');
    console.log('   Dashboard: http://localhost:3000/provider-dashboard.html');
    
    console.log('\n👑 Admin:');
    console.log('   Email: admin@fixitnow.com');
    console.log('   Password: admin123');
    console.log('   Dashboard: http://localhost:3000/admin-dashboard.html');

    console.log('\n🔧 Services Created:');
    console.log('==================');
    savedServices.forEach((service, index) => {
      console.log(`${index + 1}. ${service.name} - $${service.basePrice}`);
    });

    console.log('\n📅 Sample Booking:');
    console.log('==================');
    console.log(`Service: ${savedServices[0].name}`);
    console.log(`Customer: ${savedUser.firstName} ${savedUser.lastName}`);
    console.log(`Provider: ${savedProvider.firstName} ${savedProvider.lastName}`);
    console.log(`Status: ${savedBooking.status}`);

    console.log('\n🚀 Next Steps:');
    console.log('==================');
    console.log('1. Go to http://localhost:3000/auth.html');
    console.log('2. Login with any of the accounts above');
    console.log('3. Explore the dashboards and create more bookings!');

  } catch (error) {
    console.error('❌ Error creating demo data:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Run the demo setup
createDemoData();