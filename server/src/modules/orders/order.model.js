import mongoose from 'mongoose';
import {
  CANCELLED_BY,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  TIMELINE_EVENT,
  values,
} from '../../constants/enums.js';
import { addressSchema } from '../users/user.model.js';

const { Schema } = mongoose;

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product' },
    title: String,
    slug: String,
    image: String,
    price: Number, // unit price at the time of the order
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

    paymentMethod: { type: String, enum: values(PAYMENT_METHOD), required: true },
    payment: {
      status: { type: String, enum: values(PAYMENT_STATUS), default: PAYMENT_STATUS.UNPAID },
      transactionId: { type: String, default: '' },
      note: { type: String, default: '' },
      paidAt: Date,
    },

    status: { type: String, enum: values(ORDER_STATUS), default: ORDER_STATUS.PLACED, index: true },
    tracking: {
      courier: { type: String, default: '' },
      trackingNumber: { type: String, default: '' },
      shippedAt: Date,
    },
    deliveredAt: Date,
    cancelReason: { type: String, default: '' },
    cancelledBy: { type: String, enum: [...values(CANCELLED_BY), ''], default: '' },
    timeline: [
      {
        status: { type: String, enum: values(TIMELINE_EVENT) },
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
