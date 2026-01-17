import express from 'express';
import * as authController from '../controllers/authController.js';
import { authenticateToken, verifyMFA, rateLimitMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Public routes (with rate limiting)
router.post('/register', rateLimitMiddleware, authController.register);
router.post('/login', rateLimitMiddleware, authController.login);
router.post('/refresh-token', authController.refreshAccessToken);

// Protected routes
router.post('/setup-mfa', authenticateToken, authController.setupMFA);
router.post('/confirm-mfa', authenticateToken, authController.confirmMFASetup);
router.post('/verify-mfa', authenticateToken, authController.verifyMFACode);
router.post('/logout', authenticateToken, authController.logout);

export default router;
