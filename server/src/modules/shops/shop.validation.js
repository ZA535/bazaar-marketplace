import { PAYMENT_METHOD, SELLER_PAYMENT_METHODS, WALLET_METHODS, paymentLabel } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { isEmail, normalizePhone, num, optionalImage, str } from '../../utils/validators.js';

const wallet = (w = {}) => ({ accountTitle: str(w?.accountTitle, 80), accountNumber: str(w?.accountNumber, 40) });

/** Validates the shop form (create and update). */
export function readShopInput(body, user) {
  const name = str(body.name, 60);
  const city = str(body.city, 60);
  if (name.length < 3) throw AppError.badRequest('Shop name must be at least 3 characters.');
  if (!city) throw AppError.badRequest('Please choose your city.');

  const phone = body.phone ? normalizePhone(body.phone) : user.phone;
  if (!phone) throw AppError.badRequest(MESSAGES.PHONE_INVALID);
  const email = str(body.email, 120).toLowerCase();
  if (email && !isEmail(email)) throw AppError.badRequest('Enter a valid shop email.');

  const shippingFee = num(body.shippingFee) ?? 0;
  if (Number.isNaN(shippingFee) || shippingFee < 0 || shippingFee > 100000) {
    throw AppError.badRequest('Shipping fee must be between Rs. 0 and Rs. 100,000.');
  }

  const requested = Array.isArray(body.paymentMethods) ? body.paymentMethods : [PAYMENT_METHOD.COD];
  const paymentMethods = [...new Set(requested.filter((m) => SELLER_PAYMENT_METHODS.includes(m)))];
  if (!paymentMethods.length) throw AppError.badRequest('Choose at least one payment method for buyers.');

  const acc = body.paymentAccounts && typeof body.paymentAccounts === 'object' ? body.paymentAccounts : {};
  const paymentAccounts = {
    [PAYMENT_METHOD.JAZZCASH]: wallet(acc.jazzcash),
    [PAYMENT_METHOD.EASYPAISA]: wallet(acc.easypaisa),
    [PAYMENT_METHOD.BANK]: {
      bankName: str(acc.bank?.bankName, 80),
      accountTitle: str(acc.bank?.accountTitle, 80),
      accountNumber: str(acc.bank?.accountNumber, 40).replace(/[^\d-]/g, ''),
      iban: str(acc.bank?.iban, 34).replace(/\s/g, '').toUpperCase(),
    },
  };

  for (const method of WALLET_METHODS) {
    if (!paymentMethods.includes(method)) continue;
    const w = paymentAccounts[method];
    w.accountNumber = normalizePhone(w.accountNumber) || '';
    if (!w.accountTitle || !w.accountNumber) {
      throw AppError.badRequest(`Add your ${paymentLabel(method)} account title and mobile number.`);
    }
  }
  if (paymentMethods.includes(PAYMENT_METHOD.BANK)) {
    const b = paymentAccounts.bank;
    if (!b.bankName || !b.accountTitle || !(b.accountNumber || b.iban)) {
      throw AppError.badRequest('Add your bank name, account title and account number or IBAN.');
    }
    if (b.iban && !/^PK\d{2}[A-Z]{4}\d{16}$/.test(b.iban))
      throw AppError.badRequest('IBAN should look like PK36SCBL0000001123456702.');
  }

  return {
    name,
    city,
    phone,
    email,
    description: str(body.description, 1000),
    address: str(body.address, 300),
    logo: optionalImage(body.logo),
    banner: optionalImage(body.banner),
    shippingFee,
    paymentMethods,
    paymentAccounts,
  };
}
