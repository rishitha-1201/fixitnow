const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
async function connectDB() {
    try {
        await mongoose.connect('mongodb://localhost:27017/fixitnow', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Connected to MongoDB');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        throw error;
    }
}

const User = require('./models/User');

async function createTestProvider() {
    try {
        await connectDB();
        
        console.log('👥 Creating test provider for dashboard testing...');
        
        // Check if test provider already exists
        let testProvider = await User.findOne({ email: 'testprovider@dashboard.com' });
        
        if (testProvider) {
            console.log('✅ Test provider already exists');
            console.log('📧 Email: testprovider@dashboard.com');
            console.log('🔑 Password: password123');
            console.log('🆔 Provider ID:', testProvider._id);
            return;
        }
        
        // Create new test provider
        const hashedPassword = await bcrypt.hash('password123', 10);
        
        testProvider = new User({
            firstName: 'Test',
            lastName: 'Provider',
            email: 'testprovider@dashboard.com',
            password: hashedPassword,
            role: 'provider',
            phone: '1234567890',
            skills: ['plumbing', 'electrical'],
            serviceRadius: 25,
            isAvailable: true,
            profileCompleted: true,
            emailVerified: true
        });
        
        await testProvider.save();
        
        console.log('✅ Test provider created successfully!');
        console.log('📧 Email: testprovider@dashboard.com');
        console.log('🔑 Password: password123');
        console.log('🆔 Provider ID:', testProvider._id);
        console.log('');
        console.log('🚀 You can now login with these credentials to test the pending requests feature.');
        
    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('✅ Disconnected from MongoDB');
    }
}

createTestProvider();