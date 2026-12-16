import express from 'express';
import { registerUser, loginUser, logoutUser, getMe, forgotPassword, resetPassword, verifyEmail, resendVerification } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter, passwordResetLimiter, emailVerificationLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);
router.post('/logout', logoutUser);
router.get('/me', protect, getMe);
router.post('/forgot-password', passwordResetLimiter, forgotPassword);
router.post('/reset-password/:token', passwordResetLimiter, resetPassword);
router.post('/verify-email/:token', emailVerificationLimiter, verifyEmail);
router.post('/resend-verification', emailVerificationLimiter, resendVerification);

export default router;
