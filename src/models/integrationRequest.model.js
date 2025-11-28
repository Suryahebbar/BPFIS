import mongoose from 'mongoose';

const integrationRequestSchema = new mongoose.Schema(
  {
    // New canonical fields
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    land: { type: mongoose.Schema.Types.ObjectId, ref: 'Land', index: true },
    period: {
      start: { type: Date },
      end: { type: Date }
    },
    terms: { type: Object },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'cancelled', 'active', 'completed'], default: 'pending', index: true },
    // Legacy alias fields for backward compatibility (to be removed in a future migration)
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

integrationRequestSchema.index({ requester: 1, recipient: 1, createdAt: -1 });
integrationRequestSchema.index({ status: 1, createdAt: -1 });

export const IntegrationRequest = mongoose.model('IntegrationRequest', integrationRequestSchema);
