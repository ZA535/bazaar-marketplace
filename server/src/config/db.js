import mongoose from 'mongoose';
import { env } from './env.js';

/** Database names this app accepts without ALLOW_ANY_DB=true. */
const OWN_DB_NAME = /bazaar|marketplace/i;

export async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  const { host, name } = mongoose.connection;
  console.log(`MongoDB connected: ${host}/${name}`);

  // Safety: never read or write another app's database (e.g. a POS system) by mistake.
  if (!OWN_DB_NAME.test(name) && !env.allowAnyDb) {
    await mongoose.disconnect();
    throw new Error(
      `MONGO_URI points at the database "${name}", which does not look like this marketplace's own database.\n` +
        '  Fix: in server/.env set MONGO_URI=mongodb://127.0.0.1:27017/bazaar (or your Atlas URI ending in /bazaar).\n' +
        `  If "${name}" really is the marketplace database, add ALLOW_ANY_DB=true to server/.env.`
    );
  }
}
