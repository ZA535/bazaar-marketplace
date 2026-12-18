import http from 'node:http';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { initSocket } from './services/socket.js';
import User from './models/User.js';

/** Creates the first admin account from .env if the database has none. */
async function ensureAdmin() {
  if (await User.exists({ role: 'admin' })) return;
  const clash = await User.findOne({ $or: [{ email: env.adminEmail }, { phone: env.adminPhone }] });
  if (clash) {
    clash.role = 'admin';
    clash.isPhoneVerified = true;
    await clash.save();
    console.log(`Promoted ${clash.email} to admin.`);
    return;
  }
  await User.create({
    name: env.adminName,
    email: env.adminEmail,
    phone: env.adminPhone,
    password: env.adminPassword,
    role: 'admin',
    isPhoneVerified: true,
  });
  console.log(`Admin account created: ${env.adminEmail} (change the password after first login)`);
}

async function start() {
  await connectDB();
  await ensureAdmin();
  const server = http.createServer(createApp());
  initSocket(server);
  server.listen(env.port, () => {
    console.log(`${env.appName} API running on http://localhost:${env.port}`);
    if (env.smsProvider === 'console') console.log('OTP codes will be printed here (SMS_PROVIDER=console).');
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
