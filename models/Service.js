const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Service name is required'],
        trim: true,
        maxlength: [100, 'Service name cannot exceed 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Service description is required'],
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    category: {
        type: String,
        required: [true, 'Service category is required'],
        enum: [
            'plumbing',
            'electrical', 
            'appliance-repair',
            'carpentry',
            'painting',
            'cleaning',
            'gardening',
            'pest-control',
            'ac-repair',
            'home-security',
            'other'
        ]
    },
    basePrice: {
        type: Number,
        required: [true, 'Base price is required'],
        min: [0, 'Price cannot be negative']
    },
    priceType: {
        type: String,
        enum: ['fixed', 'hourly', 'per-unit'],
        default: 'fixed'
    },
    duration: {
        type: Number, // in minutes
        required: [true, 'Service duration is required'],
        min: [15, 'Minimum duration is 15 minutes']
    },
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    serviceArea: {
        cities: [String],
        radius: {
            type: Number, // in kilometers
            default: 25
        }
    },
    availability: {
        monday: { start: String, end: String, available: { type: Boolean, default: true } },
        tuesday: { start: String, end: String, available: { type: Boolean, default: true } },
        wednesday: { start: String, end: String, available: { type: Boolean, default: true } },
        thursday: { start: String, end: String, available: { type: Boolean, default: true } },
        friday: { start: String, end: String, available: { type: Boolean, default: true } },
        saturday: { start: String, end: String, available: { type: Boolean, default: true } },
        sunday: { start: String, end: String, available: { type: Boolean, default: false } }
    },
    images: [{
        type: String,
        validate: {
            validator: function(v) {
                return v.length <= 5;
            },
            message: 'Maximum 5 images allowed'
        }
    }],
    rating: {
        average: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },
        count: {
            type: Number,
            default: 0
        }
    },
    totalBookings: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Virtual for formatted price
serviceSchema.virtual('formattedPrice').get(function() {
    return `$${this.basePrice}${this.priceType === 'hourly' ? '/hr' : this.priceType === 'per-unit' ? '/unit' : ''}`;
});

// Virtual for formatted duration
serviceSchema.virtual('formattedDuration').get(function() {
    const hours = Math.floor(this.duration / 60);
    const minutes = this.duration % 60;
    if (hours > 0) {
        return `${hours}h ${minutes > 0 ? minutes + 'm' : ''}`;
    }
    return `${minutes}m`;
});

// Index for search optimization
serviceSchema.index({ name: 'text', description: 'text' });
serviceSchema.index({ category: 1, isActive: 1 });
serviceSchema.index({ provider: 1 });
serviceSchema.index({ 'rating.average': -1 });

// Update the updatedAt field before saving
serviceSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Service', serviceSchema);