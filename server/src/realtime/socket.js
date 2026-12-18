import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { userFromToken } from '../middlewares/auth.middleware.js';

let io = null;

/** Real-time updates (chat messages, order changes). Each user joins a private room. */
export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
    maxHttpBufferSize: 10_000, // clients only listen; they never need to send big payloads
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== 'string') throw new Error('no token');
      const user = await userFromToken(token); // rejects revoked tokens and blocked users
      socket.userId = String(user._id);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
  });

  return io;
}

/** Sends an event to every open tab of a user. Safe to call before init. */
export function emitToUser(userId, event, payload) {
  if (io && userId) io.to(`user:${String(userId)}`).emit(event, payload);
}
