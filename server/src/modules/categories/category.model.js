import mongoose from 'mongoose';
import { CATEGORY_STATUS, values } from '../../constants/enums.js';

const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true },
    icon: { type: String, default: '🛍️' },
    image: { type: String, default: '' },
    parent: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },

    // Sellers can request a missing category; an admin approves or rejects it.
    status: { type: String, enum: values(CATEGORY_STATUS), default: CATEGORY_STATUS.APPROVED, index: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    requestNote: { type: String, trim: true, maxlength: 300, default: '' },
    rejectionReason: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

/** Categories buyers and sellers can use. */
categorySchema.statics.visibleFilter = () => ({ isActive: true, status: CATEGORY_STATUS.APPROVED });

export default mongoose.model('Category', categorySchema);
