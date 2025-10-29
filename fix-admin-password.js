const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

const User = require('./models/User');

async function updateAdminPassword() {
    try {
        console.log('🔄 Updating admin password...');
        
        const hashedPassword = await bcrypt.hash('admin123', 10);
        
        const result = await User.updateOne(
            { email: 'admin@fixitnow.com' },
            { 
                password: hashedPassword,
                name: 'Administrator'
            }
        );
        
        console.log('✅ Admin password updated successfully');
        console.log('📧 Email: admin@fixitnow.com');
        console.log('🔑 Password: admin123');
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error updating admin password:', error);
        process.exit(1);
    }
}

updateAdminPassword();