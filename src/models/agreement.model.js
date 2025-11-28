import mongoose from 'mongoose';

const agreementSchema = new mongoose.Schema(
  {
    parties: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    metadata: { type: Object },
    txHash: String,
    contractAddress: String
  },
  { timestamps: true }
);

export const Agreement = mongoose.model('Agreement', agreementSchema);
