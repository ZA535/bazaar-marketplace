// Creates server/.env and client/.env from their .env.example files if they don't exist yet.
// Runs automatically before `npm run dev`; safe to run again (never overwrites an existing .env).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

for (const dir of ['server', 'client']) {
  const example = path.join(__dirname, '..', dir, '.env.example');
  const target = path.join(__dirname, '..', dir, '.env');
  if (fs.existsSync(target) || !fs.existsSync(example)) continue;
  let text = fs.readFileSync(example, 'utf8');
  // Give each install its own random JWT secret.
  text = text.replace('replace_with_a_long_random_string', crypto.randomBytes(32).toString('hex'));
  fs.writeFileSync(target, text);
  console.log(`Created ${dir}/.env from ${dir}/.env.example`);
}
