import mongoose from 'mongoose';
import { SELLER_PAYMENT_METHODS } from '../utils/constants.js';

const { Schema } = mongoose;

const walletSchema = new Schema(
  {
    accountTitle: { type: String, trim: true, maxlength: 80 },
    accountNumber: { type: String, trim: true, maxlength: 40 },
  },
  { _id: false }
);

const bankSchema = new Schema(
  {
    bankName: { type: String, trim: true, maxlength: 80 },
    accountTitle: { type: String, trim: true, maxlength: 80 },
    accountNumber: { type: String, trim: true, maxlength: 40 },
    iban: { type: String, trim: true, uppercase: true, maxlength: 34 },
  },
  { _id: false }
);

const shopSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 60, unique: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    logo: { type: String, default: '' },
    banner: { type: String, default: '' },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    city: { type: String, required: true, trim: true, maxlength: 60 },
    address: { type: String, trim: true, maxlength: 300, default: '' },

    // How buyers can pay this seller directly.
    paymentMethods: {
      type: [{ type: String, enum: SELLER_PAYMENT_METHODS }],
      default: ['cod'],
    },
    paymentAccounts: {
      jazzcash: walletSchema,
      easypaisa: walletSchema,
      bank: bankSchema,
    },
    shippingFee: { type: Number, min: 0, default: 0 },

    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
    totalSales: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Shop', shopSchema);
