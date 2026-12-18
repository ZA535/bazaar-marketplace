import mongoose from 'mongoose';

const { Schema } = mongoose;

const conversationSchema = new Schema(
  {
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', default: null }, // last product discussed
    lastMessage: {
      text: String,
      sender: { type: Schema.Types.ObjectId, ref: 'User' },
      at: Date,
    },
    unread: {
      buyer: { type: Number, default: 0 },
      seller: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

conversationSchema.index({ buyer: 1, shop: 1 }, { unique: true });

const messageSchema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, trim: true, maxlength: 2000, required: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
  },
  { timestamps: true }
);

export const Conversation = mongoose.model('Conversation', conversationSchema);
export const Message = mongoose.model('Message', messageSchema);
