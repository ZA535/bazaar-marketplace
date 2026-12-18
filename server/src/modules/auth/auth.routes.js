import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as auth from './auth.controller.js';

const router = Router();

router.post('/auth/register', rateLimits.auth, rateLimits.otp, auth.register);
router.post('/auth/verify-otp', rateLimits.auth, auth.verifyPhone);
router.post('/auth/resend-otp', rateLimits.otp, auth.resendOtp);
router.post('/auth/login', rateLimits.auth, auth.login);
router.post('/auth/login-otp/request', rateLimits.otp, auth.requestLoginOtp);
router.post('/auth/login-otp/verify', rateLimits.auth, auth.verifyLoginOtp);
router.post('/auth/forgot-password', rateLimits.otp, auth.forgotPassword);
router.post('/auth/reset-password', rateLimits.auth, auth.resetPassword);

router.get('/auth/me', protect, auth.me);
router.put('/auth/me', protect, rateLimits.write, auth.updateMe);
router.put('/auth/change-password', protect, rateLimits.auth, auth.changePassword);
router.post('/auth/logout-all', protect, auth.logoutAll);

export default router;
