/**
 * Pluggable SMS sender.
 *
 * SMS_PROVIDER=console  -> prints the message in the server terminal (development)
 * SMS_PROVIDER=http     -> calls any SMS gateway with a simple HTTP API
 *                          (most Pakistani gateways work this way). See .env.example.
 *
 * To add another provider (e.g. Twilio), create a file in this folder that exports
 * `async function send(phone, message)` and register it below.
 */
import { env } from '../../config/env.js';
import * as consoleProvider from './console.js';
import * as httpProvider from './http.js';

const providers = {
  console: consoleProvider,
  http: httpProvider,
};

export async function sendSms(phone, message) {
  const provider = providers[env.smsProvider];
  if (!provider) throw new Error(`Unknown SMS_PROVIDER "${env.smsProvider}"`);
  await provider.send(phone, message);
}
