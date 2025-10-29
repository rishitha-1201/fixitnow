// seed-users.js
const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/fixitnow';

const users = [
  {
    firstName: 'Alice',
    lastName: 'Anderson',
    email: 'alice@example.com',
    password: 'password123',
    phone: '+1234567890',
    role: 'user',
    address: { city: 'CityA' },
    isActive: true
  },
  {
    firstName: 'Bob',
    lastName: 'Brown',
    email: 'bob@example.com',
    password: 'password123',
    phone: '+1234567891',
    role: 'user',
    address: { city: 'CityB' },
    isActive: true
  },
  {
    firstName: 'Priya',
    lastName: 'Provider',
    email: 'priya.provider@example.com',
    password: 'providerpass',
    phone: '+1234567892',
    role: 'provider',
    address: { city: 'ProviderCity' },
    isActive: true
  },
  {
    firstName: 'Sam',
    lastName: 'Service',
    email: 'sam.service@example.com',
    password: 'providerpass',
    phone: '+1234567893',
    role: 'provider',
    address: { city: 'ServiceCity' },
    isActive: true
  }
];

async function seed() {
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');
  await User.deleteMany({});
  console.log('Cleared existing users');
  for (const userData of users) {
    const user = new User(userData);
    await user.save();
    console.log('Created user:', user.email);
  }
  console.log('Seeding complete!');
  mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seeding error:', err);
  mongoose.disconnect();
});
