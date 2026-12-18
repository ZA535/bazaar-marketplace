import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 100, default: '' },
    subtitle: { type: String, trim: true, maxlength: 200, default: '' },
    image: { type: String, required: true },
    link: { type: String, trim: true, default: '' },
    buttonText: { type: String, trim: true, maxlength: 30, default: 'Shop now' },
    bgColor: { type: String, default: '#1e3a8a' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Banner', bannerSchema);
