import { env } from '../../../config/env.js';

/**
 * Generic HTTP SMS gateway.
 * Placeholders {phone}, {phone92} and {message} are replaced in SMS_API_URL and SMS_API_BODY.
 * {phone} = 03001234567, {phone92} = 923001234567
 */
export async function send(phone, message) {
  if (!env.smsApiUrl) throw new Error('SMS_API_URL is not set');
  const phone92 = `92${phone.slice(1)}`;
  const fill = (template, encode) =>
    template
      .replaceAll('{phone}', encode(phone))
      .replaceAll('{phone92}', encode(phone92))
      .replaceAll('{message}', encode(message));

  const url = fill(env.smsApiUrl, encodeURIComponent);
  const headers = env.smsApiHeaders ? JSON.parse(env.smsApiHeaders) : {};
  const init = { method: env.smsApiMethod, headers };
  if (env.smsApiMethod !== 'GET' && env.smsApiBody) {
    init.body = fill(env.smsApiBody, (v) => JSON.stringify(v).slice(1, -1));
    if (!headers['Content-Type']) init.headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, init);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`SMS gateway responded ${res.status}: ${text.slice(0, 200)}`);
  }
}
