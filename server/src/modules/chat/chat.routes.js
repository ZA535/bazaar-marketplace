import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as chat from './chat.controller.js';

const router = Router();

router.get('/chat/conversations', protect, chat.listConversations);
router.post('/chat/conversations', protect, rateLimits.chat, chat.startConversation);
router.get('/chat/unread-count', protect, chat.unreadCount);
router.get('/chat/conversations/:id/messages', protect, chat.getMessages);
router.post('/chat/conversations/:id/messages', protect, rateLimits.chat, chat.sendMessage);
router.post('/chat/conversations/:id/read', protect, chat.markRead);

export default router;
