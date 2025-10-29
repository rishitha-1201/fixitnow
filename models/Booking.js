const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    bookingId: {
        type: String,
        unique: true,
        required: false // Generated automatically by pre-save hook
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false // Provider is assigned when they accept the request
    },
    service: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
        required: true
    },
    scheduledDate: {
        type: Date,
        required: [true, 'Scheduled date is required']
    },
    scheduledTime: {
        type: String,
        required: [true, 'Scheduled time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please provide time in HH:MM format']
    },
    address: {
        street: { type: String, required: true, trim: true },
        city: { type: String, required: true, trim: true },
        state: { type: String, required: true, trim: true },
        zipCode: { type: String, required: true, trim: true },
        coordinates: {
            latitude: Number,
            longitude: Number
        },
        landmarks: String
    },
    problem: {
        title: {
            type: String,
            required: [true, 'Problem title is required'],
            maxlength: [100, 'Problem title cannot exceed 100 characters']
        },
        description: {
            type: String,
            required: [true, 'Problem description is required'],
            maxlength: [1000, 'Problem description cannot exceed 1000 characters']
        },
        images: [{
            type: String,
            validate: {
                validator: function(v) {
                    return v.length <= 3;
                },
                message: 'Maximum 3 problem images allowed'
            }
        }],
        urgency: {
            type: String,
            enum: ['low', 'medium', 'high', 'emergency'],
            default: 'medium'
        }
    },
    pricing: {
        baseAmount: {
            type: Number,
            required: true,
            min: 0
        },
        additionalCharges: [{
            description: String,
            amount: Number
        }],
        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },
        paymentMethod: {
            type: String,
            enum: ['cash', 'card', 'paypal', 'bank'],
            default: 'cash'
        }
    },
    status: {
        type: String,
        enum: [
            'pending',      // Waiting for provider confirmation
            'confirmed',    // Provider confirmed the booking
            'ongoing',      // Service is in progress
            'completed',    // Service completed
            'cancelled',    // Booking cancelled
            'rejected'      // Provider rejected the booking
        ],
        default: 'pending'
    },
    timeline: [{
        status: {
            type: String,
            enum: ['pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'rejected']
        },
        timestamp: {
            type: Date,
            default: Date.now
        },
        note: String
    }],
    rating: {
        customerRating: {
            rating: { type: Number, min: 1, max: 5 },
            review: String,
            date: Date
        },
        providerRating: {
            rating: { type: Number, min: 1, max: 5 },
            review: String,
            date: Date
        }
    },
    completionDetails: {
        workStarted: Date,
        workCompleted: Date,
        workDescription: String,
        beforeImages: [String],
        afterImages: [String],
        materialsUsed: [{
            item: String,
            quantity: Number,
            cost: Number
        }]
    },
    communication: [{
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        message: {
            type: String,
            required: true,
            maxlength: [500, 'Message cannot exceed 500 characters']
        },
        timestamp: {
            type: Date,
            default: Date.now
        },
        type: {
            type: String,
            enum: ['text', 'image', 'location'],
            default: 'text'
        }
    }],
    cancellationReason: {
        reason: String,
        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: Date
    },
    payment: {
        method: {
            type: String,
            enum: ['cash', 'card', 'paypal', 'bank'],
            default: 'cash'
        },
        amount: {
            type: Number,
            min: 0
        },
        status: {
            type: String,
            enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
            default: 'pending'
        },
        transactionId: String,
        processedAt: Date,
        failureReason: String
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

// Virtual for formatted scheduled date and time
bookingSchema.virtual('scheduledDateTime').get(function() {
    const date = new Date(this.scheduledDate);
    if (!this.scheduledTime || typeof this.scheduledTime !== 'string' || !this.scheduledTime.includes(':')) {
        return date; // Return date as-is if scheduledTime is missing or invalid
    }
    const [hours, minutes] = this.scheduledTime.split(':');
    date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    return date;
});

// Virtual for full address
bookingSchema.virtual('fullAddress').get(function() {
    return `${this.address.street}, ${this.address.city}, ${this.address.state} ${this.address.zipCode}`;
});

// Generate unique booking ID before saving
bookingSchema.pre('save', async function(next) {
    if (!this.bookingId) {
        try {
            // Find the highest existing booking ID and increment
            const lastBooking = await this.constructor.findOne({}, { bookingId: 1 })
                .sort({ bookingId: -1 })
                .limit(1);
            
            let nextNumber = 1;
            if (lastBooking && lastBooking.bookingId) {
                // Extract number from FN000123 format
                const match = lastBooking.bookingId.match(/FN(\d+)/);
                if (match) {
                    nextNumber = parseInt(match[1]) + 1;
                }
            }
            
            this.bookingId = `FN${String(nextNumber).padStart(6, '0')}`;
        } catch (error) {
            console.error('Error generating booking ID:', error);
            // Fallback to timestamp-based ID
            const timestamp = Date.now().toString().slice(-6);
            this.bookingId = `FN${timestamp}`;
        }
    }
    this.updatedAt = Date.now();
    next();
});

// Add to timeline when status changes
bookingSchema.pre('save', function(next) {
    if (this.isModified('status')) {
        this.timeline.push({
            status: this.status,
            timestamp: new Date(),
            note: `Status changed to ${this.status}`
        });
    }
    next();
});

// Indexes for optimization
bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ provider: 1, createdAt: -1 });
bookingSchema.index({ status: 1, scheduledDate: 1 });
// bookingId index is already created by unique: true property

module.exports = mongoose.model('Booking', bookingSchema);