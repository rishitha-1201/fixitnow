// Create a test provider with a simple password
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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

async function createSimpleProvider() {
    try {
        await connectDB();
        
        console.log('👥 Creating simple test provider...');
        
        // Delete existing test provider if exists
        await User.deleteOne({ email: 'simple@provider.com' });
        
        // Create new simple test provider
        const hashedPassword = await bcrypt.hash('123456', 10);
        
        const testProvider = new User({
            firstName: 'Simple',
            lastName: 'Provider',
            email: 'simple@provider.com',
            password: hashedPassword,
            role: 'provider',
            phone: '9876543210',
            isActive: true,
            isVerified: true,
            emailVerified: true
        });
        
        await testProvider.save();
        
        console.log('✅ Simple test provider created!');
        console.log('📧 Email: simple@provider.com');
        console.log('🔑 Password: 123456');
        console.log('🆔 Provider ID:', testProvider._id);
        
        console.log('\n🚀 You can now login and test the provider dashboard!');
        
    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('✅ Disconnected from MongoDB');
    }
}

createSimpleProvider();