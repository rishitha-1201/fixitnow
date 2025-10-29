const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

const Service = require('./models/Service');

async function updateServicePrices() {
    try {
        console.log('💰 Updating service prices...');
        
        const serviceUpdates = [
            { name: 'Electrical Installation & Repair', price: 120 },
            { name: 'Professional Plumbing Repair', price: 75 },
            { name: 'AC Repair & Maintenance', price: 150 },
            { name: 'Interior & Exterior Painting', price: 200 },
            { name: 'Deep House Cleaning', price: 90 },
            { name: 'General Handyman Service', price: 60 }
        ];
        
        for (const update of serviceUpdates) {
            const result = await Service.updateOne(
                { name: update.name },
                { price: update.price }
            );
            
            if (result.matchedCount > 0) {
                console.log(`✅ Updated "${update.name}" price to $${update.price}`);
            } else {
                console.log(`❌ Service "${update.name}" not found`);
            }
        }
        
        // Show final services with prices
        console.log('\n📊 Final services with updated prices:');
        const finalServices = await Service.find({}).sort({ createdAt: 1 });
        finalServices.forEach((service, index) => {
            console.log(`${index + 1}. ${service.name} - $${service.price || 'undefined'}`);
        });
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error updating service prices:', error);
        process.exit(1);
    }
}

updateServicePrices();