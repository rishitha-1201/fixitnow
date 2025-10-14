const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

async function createTestUser() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fixitnow');
        console.log('Connected to MongoDB');
        
        // Check if test user already exists
        const existingUser = await User.findOne({ email: 'testuser@fixitnow.com' });
        
        if (existingUser) {
            console.log('Test user already exists');
            process.exit(0);
        }
        
        // Create test user with known password
        const hashedPassword = await bcrypt.hash('password123', 10);
        
        const testUser = new User({
            firstName: 'Test',
            lastName: 'User',
            email: 'testuser@fixitnow.com',
            password: hashedPassword,
            phone: '+1234567890',
            role: 'user',
            address: {
                street: '123 Test Street',
                city: 'Test City',
                state: 'TS',
                zipCode: '12345'
            }
        });
        
        await testUser.save();
        console.log('Test user created successfully!');
        console.log('Email: testuser@fixitnow.com');
        console.log('Password: password123');
        
        process.exit(0);
    } catch (error) {
        console.error('Error creating test user:', error);
        process.exit(1);
    }
}

createTestUser();