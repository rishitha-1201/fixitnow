const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function checkUsers() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fixitnow');
        console.log('Connected to MongoDB');
        
        const users = await User.find({});
        console.log('Users in database:');
        users.forEach(u => console.log(`${u.email} - ${u.role} - ${u.name}`));
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkUsers();