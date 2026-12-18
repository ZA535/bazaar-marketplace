import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { checkPassword, isEmail, normalizePhone, optionalImage, requirePhone, str } from '../../utils/validators.js';

export function readRegister(body) {
  const name = str(body.name, 80);
  const email = str(body.email, 120).toLowerCase();
  if (name.length < 2) throw AppError.badRequest('Please enter your name.');
  if (!isEmail(email)) throw AppError.badRequest(MESSAGES.EMAIL_INVALID);
  return { name, email, phone: requirePhone(body.phone), password: checkPassword(body.password) };
}

/** Login accepts an email or a phone number. */
export function readLogin(body) {
  const identifier = str(body.identifier, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password.slice(0, 128) : '';
  if (!identifier || !password) throw AppError.badRequest(MESSAGES.BAD_CREDENTIALS);
  const phone = normalizePhone(identifier);
  return { filter: phone ? { phone } : { email: identifier }, password };
}

export function readProfile(body) {
  const update = {};
  if (body.name !== undefined) {
    const name = str(body.name, 80);
    if (name.length < 2) throw AppError.badRequest('Name cannot be empty.');
    update.name = name;
  }
  if (body.avatar !== undefined) update.avatar = optionalImage(body.avatar);
  if (body.savedAddress && typeof body.savedAddress === 'object') {
    const a = body.savedAddress;
    update.savedAddress = {
      fullName: str(a.fullName, 80),
      phone: normalizePhone(a.phone) || '',
      address: str(a.address, 300),
      city: str(a.city, 60),
    };
  }
  return update;
}
