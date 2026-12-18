import http from 'node:http';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ROLES, SMS_PROVIDER } from './constants/enums.js';
import User from './modules/users/user.model.js';
import { initSocket } from './realtime/socket.js';

/** Creates the first admin account from .env if the database has none. */
async function ensureAdmin() {
  if (await User.exists({ role: ROLES.ADMIN })) return;
  const clash = await User.findOne({ $or: [{ email: env.adminEmail }, { phone: env.adminPhone }] });
  if (clash) {
    clash.role = ROLES.ADMIN;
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
    role: ROLES.ADMIN,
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
    if (env.smsProvider === SMS_PROVIDER.CONSOLE) console.log('OTP codes will be printed here (SMS_PROVIDER=console).');
  });
}

start().catch((err) => {
  console.error(`\nFailed to start server: ${err.message}\n`);
  process.exit(1);
});
