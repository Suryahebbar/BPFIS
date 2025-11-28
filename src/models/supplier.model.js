import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
    companyName: String,
    gstin: String
  },
  { timestamps: true }
);

export const Supplier = mongoose.model('Supplier', supplierSchema);
