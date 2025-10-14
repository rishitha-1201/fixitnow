const mongoose = require('mongoose');
const Service = require('./models/Service');
const User = require('./models/User');
require('dotenv').config();

const sampleServices = [
    {
        name: "Professional Plumbing Repair",
        description: "Expert plumbing services including leak repairs, pipe installation, and emergency fixes",
        category: "plumbing",
        basePrice: 75,
        duration: 150, // 2.5 hours in minutes
        isActive: true,
        rating: { average: 4.8, count: 45 },
        totalBookings: 45
    },
    {
        name: "Electrical Installation & Repair",
        description: "Licensed electrician services for wiring, outlet installation, and safety inspections",
        category: "electrical", 
        basePrice: 120,
        duration: 180, // 3 hours in minutes
        isActive: true,
        rating: { average: 4.9, count: 38 },
        totalBookings: 38
    },
    {
        name: "Interior & Exterior Painting",
        description: "Professional painting services with premium materials and color consultation",
        category: "painting",
        basePrice: 200,
        duration: 480, // 8 hours in minutes
        isActive: true,
        rating: { average: 4.7, count: 52 },
        totalBookings: 52
    },
    {
        name: "Deep House Cleaning",
        description: "Comprehensive cleaning service including all rooms, bathrooms, and kitchen",
        category: "cleaning",
        basePrice: 90,
        duration: 210, // 3.5 hours in minutes
        isActive: true,
        rating: { average: 4.6, count: 67 },
        totalBookings: 67
    },
    {
        name: "General Handyman Service",
        description: "General home repairs, furniture assembly, and maintenance tasks",
        category: "other",
        basePrice: 60,
        duration: 120, // 2 hours in minutes
        isActive: true,
        rating: { average: 4.5, count: 34 },
        totalBookings: 34
    },
    {
        name: "AC Repair & Maintenance",
        description: "Heating and cooling system maintenance, repairs, and installations",
        category: "ac-repair",
        basePrice: 150,
        duration: 180, // 3 hours in minutes
        isActive: true,
        rating: { average: 4.8, count: 29 },
        totalBookings: 29
    }
];

async function seedServices() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fixitnow');
        console.log('Connected to MongoDB');

        // Find a provider user to assign services to
        const provider = await User.findOne({ role: 'provider' });
        if (!provider) {
            console.log('No provider found. Please create a provider user first.');
            process.exit(1);
        }

        // Clear existing services
        await Service.deleteMany({});
        console.log('Cleared existing services');

        // Add provider ID to each service
        const servicesWithProvider = sampleServices.map(service => ({
            ...service,
            provider: provider._id
        }));

        // Insert sample services
        const insertedServices = await Service.insertMany(servicesWithProvider);
        console.log(`Inserted ${insertedServices.length} sample services`);

        console.log('Sample services created successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding services:', error);
        process.exit(1);
    }
}

seedServices();