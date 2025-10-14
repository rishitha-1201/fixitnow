const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking',
        required: true,
        unique: true // One review per booking
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    service: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
        required: true
    },
    rating: {
        overall: {
            type: Number,
            required: [true, 'Overall rating is required'],
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        },
        punctuality: {
            type: Number,
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        },
        quality: {
            type: Number,
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        },
        professionalism: {
            type: Number,
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        },
        value: {
            type: Number,
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        }
    },
    review: {
        title: {
            type: String,
            maxlength: [100, 'Review title cannot exceed 100 characters']
        },
        comment: {
            type: String,
            required: [true, 'Review comment is required'],
            maxlength: [1000, 'Review comment cannot exceed 1000 characters']
        },
        pros: [String],
        cons: [String]
    },
    images: [{
        type: String,
        validate: {
            validator: function(v) {
                return v.length <= 5;
            },
            message: 'Maximum 5 review images allowed'
        }
    }],
    wouldRecommend: {
        type: Boolean,
        default: true
    },
    isVerified: {
        type: Boolean,
        default: true // Since it's linked to actual booking
    },
    helpfulVotes: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        vote: {
            type: String,
            enum: ['helpful', 'not-helpful']
        }
    }],
    providerResponse: {
        comment: {
            type: String,
            maxlength: [500, 'Provider response cannot exceed 500 characters']
        },
        respondedAt: Date
    },
    isVisible: {
        type: Boolean,
        default: true
    },
    reportCount: {
        type: Number,
        default: 0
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

// Virtual for helpful votes count
reviewSchema.virtual('helpfulCount').get(function() {
    return this.helpfulVotes.filter(vote => vote.vote === 'helpful').length;
});

// Virtual for not helpful votes count
reviewSchema.virtual('notHelpfulCount').get(function() {
    return this.helpfulVotes.filter(vote => vote.vote === 'not-helpful').length;
});

// Virtual for average detailed rating
reviewSchema.virtual('averageDetailedRating').get(function() {
    const ratings = [
        this.rating.punctuality,
        this.rating.quality,
        this.rating.professionalism,
        this.rating.value
    ].filter(rating => rating !== undefined);
    
    if (ratings.length === 0) return this.rating.overall;
    
    return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
});

// Update service rating when review is saved
reviewSchema.post('save', async function() {
    try {
        const Service = mongoose.model('Service');
        const Review = mongoose.model('Review');
        
        // Calculate new average rating for the service
        const reviews = await Review.find({ 
            service: this.service,
            isVisible: true 
        });
        
        if (reviews.length > 0) {
            const totalRating = reviews.reduce((sum, review) => sum + review.rating.overall, 0);
            const averageRating = totalRating / reviews.length;
            
            await Service.findByIdAndUpdate(this.service, {
                'rating.average': Math.round(averageRating * 10) / 10, // Round to 1 decimal
                'rating.count': reviews.length
            });
        }
    } catch (error) {
        console.error('Error updating service rating:', error);
    }
});

// Update service rating when review is deleted
reviewSchema.post('findOneAndDelete', async function(doc) {
    if (doc) {
        try {
            const Service = mongoose.model('Service');
            const Review = mongoose.model('Review');
            
            const reviews = await Review.find({ 
                service: doc.service,
                isVisible: true 
            });
            
            if (reviews.length > 0) {
                const totalRating = reviews.reduce((sum, review) => sum + review.rating.overall, 0);
                const averageRating = totalRating / reviews.length;
                
                await Service.findByIdAndUpdate(doc.service, {
                    'rating.average': Math.round(averageRating * 10) / 10,
                    'rating.count': reviews.length
                });
            } else {
                await Service.findByIdAndUpdate(doc.service, {
                    'rating.average': 0,
                    'rating.count': 0
                });
            }
        } catch (error) {
            console.error('Error updating service rating after deletion:', error);
        }
    }
});

// Indexes for optimization
reviewSchema.index({ service: 1, isVisible: 1 });
reviewSchema.index({ provider: 1, createdAt: -1 });
reviewSchema.index({ customer: 1 });
reviewSchema.index({ 'rating.overall': -1 });

// Update the updatedAt field before saving
reviewSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Review', reviewSchema);