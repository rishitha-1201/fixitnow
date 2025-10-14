const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
    createTestProvider();
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

async function createTestProvider() {
    try {
        // Create a new test provider account
        const email = 'newprovider@test.com';
        
        // Check if this provider already exists
        const existingProvider = await User.findOne({ email });
        if (existingProvider) {
            console.log('❌ Provider with this email already exists');
            console.log('✅ Provider details:', existingProvider.firstName, existingProvider.lastName);
            process.exit(0);
            return;
        }

        console.log('🔧 Creating new test provider...');
        
        const hashedPassword = await bcrypt.hash('password123', 10);
        
        const newProvider = new User({
            firstName: 'New',
            lastName: 'Provider',
            email: email,
            password: hashedPassword,
            role: 'provider',
            phone: '1234567899',
            address: {
                street: '456 New Provider St',
                city: 'New City',
                state: 'NC',
                zipCode: '54321'
            },
            isVerified: true,
            isActive: true
        });
        
        await newProvider.save();
        
        console.log('✅ New test provider created successfully!');
        console.log('📧 Email:', email);
        console.log('🔑 Password: password123');
        console.log('👤 Provider ID:', newProvider._id.toString());
        console.log('\n🎯 You can now login with this account to test separate provider data');
        
    } catch (error) {
        console.error('Error creating test provider:', error);
    } finally {
        mongoose.disconnect();
    }
}