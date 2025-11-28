import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    filename: String,
    mimetype: String,
    size: Number,
    url: String,
    ipfsCid: String,
    checksumSha256: { type: String, index: true },
    tags: [{ type: String, index: true }],
    verified: { type: Boolean, default: false },
    linkedModel: { type: String, enum: ['Land','Agreement','IntegrationRequest','Order','User'], index: true },
    linkedId: { type: mongoose.Schema.Types.ObjectId, index: true }
  },
  { timestamps: true }
);

documentSchema.index({ owner: 1, createdAt: -1 });
documentSchema.index({ linkedModel: 1, linkedId: 1 });

export const Document = mongoose.model('Document', documentSchema);
