import mongoose from 'mongoose';
import { FULFILLMENT_TYPE, LIMITS, PRODUCT_CONDITION, PRODUCT_STATUS, values } from '../../constants/enums.js';

const { Schema } = mongoose;

const optionSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 30 },
    values: [{ type: String, trim: true, maxlength: 40 }],
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    price: { type: Number, required: true, min: 1, max: 100000000 },
    discountPrice: { type: Number, min: 0, default: null },
    // Price the buyer actually pays; kept in sync for filtering and sorting.
    effectivePrice: { type: Number, index: true },
    stock: { type: Number, required: true, min: 0, max: 1000000, default: 0 },
    images: {
      type: [String],
      validate: [
        (arr) => arr.length >= 1 && arr.length <= LIMITS.PRODUCT_IMAGES_MAX,
        `Add between 1 and ${LIMITS.PRODUCT_IMAGES_MAX} images`,
      ],
    },
    options: [optionSchema], // e.g. [{ name: 'Size', values: ['S','M','L'] }]
    fulfillmentType: { type: String, enum: values(FULFILLMENT_TYPE), default: FULFILLMENT_TYPE.OWN_STOCK },
    condition: { type: String, enum: values(PRODUCT_CONDITION), default: PRODUCT_CONDITION.NEW },

    status: { type: String, enum: values(PRODUCT_STATUS), default: PRODUCT_STATUS.PENDING, index: true },
    isApproved: { type: Boolean, default: false },
    rejectionReason: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false, index: true },

    location: { type: String, default: '', index: true }, // shop city, copied for filtering
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
    soldCount: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.pre('validate', function syncPrice() {
  if (this.discountPrice === undefined || this.discountPrice === 0) this.discountPrice = null;
  if (this.discountPrice !== null && this.discountPrice >= this.price) {
    this.invalidate('discountPrice', 'Discount price must be lower than the price');
  }
  this.effectivePrice = this.discountPrice ?? this.price;
});

productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, soldCount: -1 });

export default mongoose.model('Product', productSchema);
