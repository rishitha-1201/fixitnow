const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/fixitnow', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

const Service = require('./models/Service');

async function updateServiceBasePrices() {
    try {
        console.log('💰 Updating service base prices...');
        
        const serviceUpdates = [
            { name: 'Electrical Installation & Repair', basePrice: 120 },
            { name: 'Professional Plumbing Repair', basePrice: 75 },
            { name: 'AC Repair & Maintenance', basePrice: 150 },
            { name: 'Interior & Exterior Painting', basePrice: 200 },
            { name: 'Deep House Cleaning', basePrice: 90 },
            { name: 'General Handyman Service', basePrice: 60 }
        ];
        
        for (const update of serviceUpdates) {
            const result = await Service.updateOne(
                { name: update.name },
                { basePrice: update.basePrice }
            );
            
            if (result.matchedCount > 0) {
                console.log(`✅ Updated "${update.name}" basePrice to $${update.basePrice}`);
            } else {
                console.log(`❌ Service "${update.name}" not found`);
            }
        }
        
        // Show final services with basePrice
        console.log('\n📊 Final services with updated base prices:');
        const finalServices = await Service.find({}).sort({ createdAt: 1 });
        finalServices.forEach((service, index) => {
            console.log(`${index + 1}. ${service.name} - $${service.basePrice || 'undefined'}`);
        });
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error updating service base prices:', error);
        process.exit(1);
    }
}

updateServiceBasePrices();