import mongoose from 'mongoose';

const farmerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
    address: String,
    bankAccount: String
  },
  { timestamps: true }
);

export const Farmer = mongoose.model('Farmer', farmerSchema);
