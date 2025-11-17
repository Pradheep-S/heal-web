import express from 'express';
import { 
  authRateLimiter, 
  passwordResetRateLimiter 
} from '../middleware/rateLimiter.js';
import { refreshTokenMiddleware } from '../middleware/auth.js';
import {
  signup,
  login,
  refreshToken,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyEmail
} from '../controllers/auth.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Public routes with rate limiting
router.post('/signup', authRateLimiter, signup);
router.post('/login', authRateLimiter, login);
router.post('/refresh', refreshTokenMiddleware, refreshToken);
router.post('/forgot-password', passwordResetRateLimiter, forgotPassword);
router.post('/verify-email', verifyEmail);

// Protected routes
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, getMe);
router.put('/profile', authMiddleware, updateProfile);
router.put('/change-password', authMiddleware, changePassword);

export default router;