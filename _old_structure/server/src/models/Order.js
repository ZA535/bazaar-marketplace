import mongoose from 'mongoose';
import { addressSchema } from './User.js';
import { ALL_PAYMENT_METHODS, ORDER_STATUSES, PAYMENT_STATUSES } from '../utils/constants.js';

const { Schema } = mongoose;

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product' },
    title: String,
    slug: String,
    image: String,
    price: Number, // unit price at time of order
    quantity: { type: Number, min: 1 },
    selectedOptions: [{ name: String, value: String, _id: false }],
    subtotal: Number,
  },
  { _id: true }
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    items: [orderItemSchema],
    itemsTotal: { type: Number, required: true },
    shippingFee: { type: Number, default: 0 },
    total: { type: Number, required: true },
    shippingAddress: { type: addressSchema, required: true },
    buyerNote: { type: String, maxlength: 500, default: '' },

    paymentMethod: { type: String, enum: ALL_PAYMENT_METHODS, required: true },
    payment: {
      status: { type: String, enum: PAYMENT_STATUSES, default: 'unpaid' },
      transactionId: { type: String, default: '' },
      note: { type: String, default: '' },
      paidAt: Date,
    },

    status: { type: String, enum: ORDER_STATUSES, default: 'placed', index: true },
    tracking: {
      courier: { type: String, default: '' },
      trackingNumber: { type: String, default: '' },
      shippedAt: Date,
    },
    deliveredAt: Date,
    cancelReason: { type: String, default: '' },
    cancelledBy: { type: String, enum: ['buyer', 'seller', 'admin', ''], default: '' },
    timeline: [
      {
        status: String,
        note: String,
        at: { type: Date, default: Date.now },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

orderSchema.index({ shop: 1, status: 1, createdAt: -1 });

orderSchema.methods.addEvent = function addEvent(status, note = '') {
  this.timeline.push({ status, note, at: new Date() });
};

export default mongoose.model('Order', orderSchema);
