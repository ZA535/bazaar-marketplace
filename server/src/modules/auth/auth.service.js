import bcrypt from 'bcryptjs';
import { ERROR_CODE, LIMITS } from '../../constants/enums.js';
import { signToken } from '../../middlewares/auth.middleware.js';
import { AppError } from '../../utils/AppError.js';
import Shop from '../shops/shop.model.js';
import User from '../users/user.model.js';
import { serializeUser } from '../users/user.serializer.js';

// Used when no user matches, so a failed login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

/** Token + user payload returned after any successful sign-in. */
export async function buildSession(user) {
  const shop = await Shop.findOne({ owner: user._id }).select('name slug logo status');
  return { token: signToken(user), user: serializeUser(user, shop) };
}

/** Checks the password with lockout after repeated failures. Returns the user or throws. */
export async function checkCredentials(filter, password, badMessage) {
  const user = await User.findOne(filter).select('+password +failedLoginCount +lockUntil');
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw AppError.unauthorized(badMessage);
  }
  if (user.isLocked()) {
    const minutes = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw AppError.tooMany(`Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`, {
      code: ERROR_CODE.ACCOUNT_LOCKED,
    });
  }
  if (!(await user.comparePassword(password))) {
    const failures = (user.failedLoginCount || 0) + 1;
    const lock = failures >= LIMITS.LOGIN_FAILURES_BEFORE_LOCK;
    await User.updateOne(
      { _id: user._id },
      lock
        ? { failedLoginCount: 0, lockUntil: new Date(Date.now() + LIMITS.LOGIN_LOCK_MINUTES * 60000) }
        : { failedLoginCount: failures }
    );
    throw AppError.unauthorized(badMessage);
  }
  if (user.failedLoginCount || user.lockUntil) {
    await User.updateOne({ _id: user._id }, { failedLoginCount: 0, lockUntil: null });
  }
  return user;
}
