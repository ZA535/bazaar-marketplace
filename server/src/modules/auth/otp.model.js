import mongoose from 'mongoose';
import { OTP_PURPOSE, values } from '../../constants/enums.js';

const otpSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true },
    purpose: { type: String, enum: values(OTP_PURPOSE), required: true },
    codeHash: { type: String, default: '' }, // emptied once the code is used
    codeExpiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: Date.now },
    // Hourly cap so nobody can flood a number with SMS (and run up the SMS bill).
    sendCount: { type: Number, default: 0 },
    windowStart: { type: Date, default: Date.now },
    // MongoDB removes the document once it expires.
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

otpSchema.index({ phone: 1, purpose: 1 }, { unique: true });

export default mongoose.model('Otp', otpSchema);
