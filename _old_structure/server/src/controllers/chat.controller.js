// Buyer <-> seller messaging. REST for history, Socket.IO for live delivery.
import { Conversation, Message } from '../models/Chat.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import { emitToUser } from '../services/socket.js';
import { AppError, isId, pageMeta, paginate, str } from '../utils/helpers.js';

const roleIn = (conv, userId) =>
  String(conv.buyer?._id || conv.buyer) === String(userId)
    ? 'buyer'
    : String(conv.seller?._id || conv.seller) === String(userId)
      ? 'seller'
      : null;

async function myConversation(req) {
  if (!isId(req.params.id)) throw new AppError('Invalid conversation.', 400);
  const conv = await Conversation.findById(req.params.id);
  if (!conv || !roleIn(conv, req.user._id)) throw new AppError('Conversation not found.', 404);
  return conv;
}

const populateConv = (query) =>
  query
    .populate('buyer', 'name avatar')
    .populate('seller', 'name')
    .populate('shop', 'name slug logo')
    .populate('product', 'title slug images effectivePrice');

// Seller starting a chat with a buyer who ordered from them: { buyerId }
async function startAsSeller(req, res) {
  const { buyerId } = req.body;
  if (!isId(buyerId)) throw new AppError('Invalid buyer.', 400);
  const shop = await Shop.findOne({ owner: req.user._id }).select('_id');
  if (!shop) throw new AppError('Create your shop first.', 403);
  if (!(await Order.exists({ shop: shop._id, buyer: buyerId }))) {
    throw new AppError('You can only message buyers who ordered from your shop.', 403);
  }
  const conv = await Conversation.findOneAndUpdate(
    { buyer: buyerId, shop: shop._id },
    { $setOnInsert: { seller: req.user._id } },
    { upsert: true, returnDocument: 'after' }
  );
  res.json({ conversation: await populateConv(Conversation.findById(conv._id)).lean() });
}

// POST /api/chat/conversations   { shopId, productId? }  (buyer) or { buyerId } (seller) -> find or start
export async function startConversation(req, res) {
  if (req.body.buyerId) return startAsSeller(req, res);
  const { shopId, productId } = req.body;
  if (!isId(shopId)) throw new AppError('Invalid shop.', 400);
  const shop = await Shop.findById(shopId).select('owner status');
  if (!shop || shop.status !== 'active') throw new AppError('This seller is not available.', 404);
  if (String(shop.owner) === String(req.user._id)) throw new AppError('This is your own shop.', 400);

  let product = null;
  if (productId && isId(productId)) {
    product = await Product.findOne({ _id: productId, shop: shop._id }).select('_id');
  }

  const conv = await Conversation.findOneAndUpdate(
    { buyer: req.user._id, shop: shop._id },
    {
      $setOnInsert: { seller: shop.owner },
      ...(product ? { $set: { product: product._id } } : {}),
    },
    { upsert: true, returnDocument: 'after' }
  );
  res.json({ conversation: await populateConv(Conversation.findById(conv._id)).lean() });
}

// GET /api/chat/conversations
export async function listConversations(req, res) {
  const conversations = await populateConv(
    Conversation.find({ $or: [{ buyer: req.user._id }, { seller: req.user._id }] }).sort('-updatedAt').limit(100)
  ).lean();
  res.json({
    conversations: conversations.map((c) => ({
      ...c,
      myRole: roleIn(c, req.user._id),
      unreadCount: roleIn(c, req.user._id) === 'buyer' ? c.unread.buyer : c.unread.seller,
    })),
  });
}

// GET /api/chat/unread-count
export async function unreadCount(req, res) {
  const [asBuyer, asSeller] = await Promise.all([
    Conversation.aggregate([{ $match: { buyer: req.user._id } }, { $group: { _id: null, n: { $sum: '$unread.buyer' } } }]),
    Conversation.aggregate([{ $match: { seller: req.user._id } }, { $group: { _id: null, n: { $sum: '$unread.seller' } } }]),
  ]);
  res.json({ count: (asBuyer[0]?.n || 0) + (asSeller[0]?.n || 0) });
}

// GET /api/chat/conversations/:id/messages?page=
export async function getMessages(req, res) {
  const conv = await myConversation(req);
  const { page, limit, skip } = paginate(req.query, 50, 100);
  const [messages, total] = await Promise.all([
    Message.find({ conversation: conv._id })
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .populate('product', 'title slug images effectivePrice')
      .lean(),
    Message.countDocuments({ conversation: conv._id }),
  ]);
  // Opening the thread marks it read for me.
  const role = roleIn(conv, req.user._id);
  if (conv.unread[role]) {
    conv.unread[role] = 0;
    await conv.save();
  }
  res.json({
    conversation: await populateConv(Conversation.findById(conv._id)).lean(),
    messages: messages.reverse(),
    ...pageMeta(total, page, limit),
  });
}

// POST /api/chat/conversations/:id/messages   { text, productId? }
export async function sendMessage(req, res) {
  const conv = await myConversation(req);
  const text = str(req.body.text, 2000);
  if (!text) throw new AppError('Message cannot be empty.', 400);
  const role = roleIn(conv, req.user._id);
  const other = role === 'buyer' ? 'seller' : 'buyer';

  const product = req.body.productId && isId(req.body.productId) ? req.body.productId : null;
  const message = await Message.create({ conversation: conv._id, sender: req.user._id, text, product });
  conv.lastMessage = { text: text.slice(0, 140), sender: req.user._id, at: message.createdAt };
  conv.unread[other] += 1;
  if (product) conv.product = product;
  await conv.save();

  const payload = { conversationId: String(conv._id), message: message.toObject() };
  emitToUser(conv[other], 'message:new', payload);
  emitToUser(req.user._id, 'message:new', payload); // other open tabs of the sender
  res.status(201).json({ message });
}

// POST /api/chat/conversations/:id/read
export async function markRead(req, res) {
  const conv = await myConversation(req);
  conv.unread[roleIn(conv, req.user._id)] = 0;
  await conv.save();
  res.json({ ok: true });
}
