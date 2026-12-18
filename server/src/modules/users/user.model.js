import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ROLES, values } from '../../constants/enums.js';

const { Schema } = mongoose;
const BCRYPT_ROUNDS = 12;

const optionSchema = new Schema({ name: String, value: String }, { _id: false });

const cartItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, min: 1, max: 999, default: 1 },
    selectedOptions: [optionSchema],
  },
  { timestamps: true }
);

export const addressSchema = new Schema(
  {
    fullName: { type: String, trim: true, maxlength: 80 },
    phone: { type: String, trim: true },
    address: { type: String, trim: true, maxlength: 300 },
    city: { type: String, trim: true, maxlength: 60 },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: values(ROLES), default: ROLES.BUYER, index: true },
    isPhoneVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    avatar: { type: String, default: '' },
    savedAddress: addressSchema,
    cart: { type: [cartItemSchema], validate: [(arr) => arr.length <= 100, 'Your cart is full.'] },
    wishlist: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
      validate: [(arr) => arr.length <= 500, 'Your wishlist is full.'],
    },

    // Security
    tokenVersion: { type: Number, default: 0 }, // bump to log out every device (never sent to clients)
    failedLoginCount: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
  // A new password signs out every other device (old tokens carry the old version).
  if (!this.isNew) this.tokenVersion = (this.tokenVersion || 0) + 1;
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(typeof candidate === 'string' ? candidate : '', this.password);
};

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil > new Date());
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.failedLoginCount;
    delete ret.lockUntil;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
