const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

const User = require('./models/User');

async function checkAdminUser() {
    try {
        console.log('🔍 Checking admin user...');
        
        // Find the admin user
        const adminUser = await User.findOne({ email: 'admin@fixitnow.com' });
        
        if (!adminUser) {
            console.log('❌ Admin user not found');
            
            // Create admin user
            console.log('📝 Creating new admin user...');
            const hashedPassword = await bcrypt.hash('admin123', 10);
            
            const newAdmin = new User({
                name: 'Administrator',
                email: 'admin@fixitnow.com',
                password: hashedPassword,
                role: 'admin',
                isActive: true
            });
            
            await newAdmin.save();
            console.log('✅ Admin user created successfully');
        } else {
            console.log('✅ Admin user found:', {
                id: adminUser._id,
                name: adminUser.name,
                email: adminUser.email,
                role: adminUser.role
            });
            
            // Test the password
            const testPassword = 'admin123';
            const isValidPassword = await bcrypt.compare(testPassword, adminUser.password);
            console.log(`Password '${testPassword}' is valid:`, isValidPassword);
            
            if (!isValidPassword) {
                console.log('🔄 Updating admin password...');
                const hashedPassword = await bcrypt.hash('admin123', 10);
                adminUser.password = hashedPassword;
                await adminUser.save();
                console.log('✅ Admin password updated');
            }
        }
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

checkAdminUser();