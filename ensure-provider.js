const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
    ensureProvider();
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

async function ensureProvider() {
    try {
        // Check if provider exists
        let provider = await User.findOne({ role: 'provider' });
        
        if (!provider) {
            console.log('🔧 Creating provider user...');
            
            // Create provider user
            const hashedPassword = await bcrypt.hash('password123', 10);
            
            provider = new User({
                firstName: 'John',
                lastName: 'Smith',
                email: 'provider@fixitnow.com',
                password: hashedPassword,
                role: 'provider',
                phone: '1234567890',
                address: {
                    street: '123 Provider St',
                    city: 'Provider City',
                    state: 'PC',
                    zipCode: '12345'
                },
                isVerified: true
            });
            
            await provider.save();
            console.log('✅ Provider user created');
        } else {
            console.log('✅ Provider user already exists:', provider.email);
        }
        
        console.log('\n📋 Provider Login Details:');
        console.log('Email: provider@fixitnow.com');
        console.log('Password: password123');
        console.log('Role: provider');
        console.log('ID:', provider._id.toString());
        
    } catch (error) {
        console.error('Error ensuring provider:', error);
    } finally {
        mongoose.disconnect();
    }
}