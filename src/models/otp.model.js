import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema(
  {
    phone: { type: String, index: true },
    email: { type: String, index: true },
    code: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: '5m' } }
  },
  { timestamps: true }
);

export const Otp = mongoose.model('Otp', otpSchema);
