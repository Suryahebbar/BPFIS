import mongoose from 'mongoose';

const landSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    area: { type: Number, required: true },
    location: { type: String, required: true },
    geo: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        validate: {
          validator: function (v) {
            return Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number');
          },
          message: 'geo.coordinates must be [lng, lat] numbers',
        },
      },
    },
    documents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Document' }],
    verification: {
      isVerified: { type: Boolean, default: false },
      verifiedAt: { type: Date },
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      notes: { type: String },
      adminOverride: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

// Indexes for fast lookups and geospatial queries
landSchema.index({ owner: 1, createdAt: -1 });
landSchema.index({ geo: '2dsphere' });

export const Land = mongoose.model('Land', landSchema);
