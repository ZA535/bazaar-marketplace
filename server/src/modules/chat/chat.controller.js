// Buyer <-> seller messaging. REST for history, Socket.IO for live delivery.
import { ROLES, SHOP_STATUS, SOCKET_EVENT } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { emitToUser } from '../../realtime/socket.js';
import { AppError } from '../../utils/AppError.js';
import { pageMeta, paginate } from '../../utils/pagination.js';
import { isId, str } from '../../utils/validators.js';
import Order from '../orders/order.model.js';
import Product from '../products/product.model.js';
import Shop from '../shops/shop.model.js';
import { Conversation, Message } from './chat.model.js';

/** 'buyer' or 'seller' depending on which side of the conversation the user is (null if neither). */
const roleIn = (conv, userId) =>
  String(conv.buyer?._id || conv.buyer) === String(userId)
    ? ROLES.BUYER
    : String(conv.seller?._id || conv.seller) === String(userId)
      ? ROLES.SELLER
      : null;

async function myConversation(req) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('conversation'));
  const conv = await Conversation.findById(req.params.id);
  if (!conv || !roleIn(conv, req.user._id)) throw AppError.notFound(MESSAGES.notFound('Conversation'));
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
  if (!isId(buyerId)) throw AppError.badRequest(MESSAGES.invalid('buyer'));
  const shop = await Shop.findOne({ owner: req.user._id }).select('_id');
  if (!shop) throw AppError.forbidden(MESSAGES.CREATE_SHOP_FIRST);
  if (!(await Order.exists({ shop: shop._id, buyer: buyerId }))) {
    throw AppError.forbidden('You can only message buyers who ordered from your shop.');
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
  if (!isId(shopId)) throw AppError.badRequest(MESSAGES.invalid('shop'));
  const shop = await Shop.findById(shopId).select('owner status');
  if (!shop || shop.status !== SHOP_STATUS.ACTIVE) throw AppError.notFound('This seller is not available.');
  if (String(shop.owner) === String(req.user._id)) throw AppError.badRequest('This is your own shop.');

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
    Conversation.find({ $or: [{ buyer: req.user._id }, { seller: req.user._id }] })
      .sort('-updatedAt')
      .limit(100)
  ).lean();
  res.json({
    conversations: conversations.map((c) => ({
      ...c,
      myRole: roleIn(c, req.user._id),
      unreadCount: roleIn(c, req.user._id) === ROLES.BUYER ? c.unread.buyer : c.unread.seller,
    })),
  });
}

// GET /api/chat/unread-count
export async function unreadCount(req, res) {
  const [asBuyer, asSeller] = await Promise.all([
    Conversation.aggregate([
      { $match: { buyer: req.user._id } },
      { $group: { _id: null, n: { $sum: '$unread.buyer' } } },
    ]),
    Conversation.aggregate([
      { $match: { seller: req.user._id } },
      { $group: { _id: null, n: { $sum: '$unread.seller' } } },
    ]),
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
  if (!text) throw AppError.badRequest('Message cannot be empty.');
  const role = roleIn(conv, req.user._id);
  const other = role === ROLES.BUYER ? ROLES.SELLER : ROLES.BUYER;

  // Only products of this conversation's shop can be attached.
  const product =
    isId(req.body.productId) && (await Product.exists({ _id: req.body.productId, shop: conv.shop }))
      ? req.body.productId
      : null;
  const message = await Message.create({ conversation: conv._id, sender: req.user._id, text, product });
  conv.lastMessage = { text: text.slice(0, 140), sender: req.user._id, at: message.createdAt };
  conv.unread[other] += 1;
  if (product) conv.product = product;
  await conv.save();

  const payload = { conversationId: String(conv._id), message: message.toObject() };
  emitToUser(conv[other], SOCKET_EVENT.MESSAGE_NEW, payload);
  emitToUser(req.user._id, SOCKET_EVENT.MESSAGE_NEW, payload); // other open tabs of the sender
  res.status(201).json({ message });
}

// POST /api/chat/conversations/:id/read
export async function markRead(req, res) {
  const conv = await myConversation(req);
  conv.unread[roleIn(conv, req.user._id)] = 0;
  await conv.save();
  res.json({ ok: true });
}
