import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as auth from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Slow down brute-force attempts on login and OTP endpoints.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
});

router.post('/register', limiter, auth.register);
router.post('/verify-otp', limiter, auth.verifyPhone);
router.post('/resend-otp', limiter, auth.resendOtp);
router.post('/login', limiter, auth.login);
router.post('/login-otp/request', limiter, auth.requestLoginOtp);
router.post('/login-otp/verify', limiter, auth.verifyLoginOtp);
router.post('/forgot-password', limiter, auth.forgotPassword);
router.post('/reset-password', limiter, auth.resetPassword);

router.get('/me', protect, auth.me);
router.put('/me', protect, auth.updateMe);
router.put('/change-password', protect, auth.changePassword);

export default router;
