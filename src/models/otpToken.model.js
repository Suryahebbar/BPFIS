import mongoose from 'mongoose';

const otpTokenSchema = new mongoose.Schema(
  {
    phone: { type: String, index: true },
    email: { type: String, index: true },
    code: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: '5m' } }
  },
  { timestamps: true }
);

export const OtpToken = mongoose.model('OtpToken', otpTokenSchema);
