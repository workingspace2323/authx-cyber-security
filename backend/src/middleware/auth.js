import { verifyAccessToken } from '../utils/tokenUtils.js';
import Session from '../models/Session.js';
import User from '../models/User.js';

/**
 * Verify JWT token and authenticate user
 */
export const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const decoded = verifyAccessToken(token);

    if (!decoded) {
      return res.status(401).json({ message: 'Invalid or expired access token' });
    }

    // Verify session is active
    const session = await Session.findOne({ token, isActive: true });

    if (!session) {
      return res.status(401).json({ message: 'Session not found or expired' });
    }

    // Get user
    const user = await User.findById(decoded.userId);

    if (!user || user.status !== 'active') {
      return res.status(401).json({ message: 'User not found or inactive' });
    }

    // Update last activity
    session.lastActivityAt = new Date();
    await session.save();

    req.user = user;
    req.session = session;
    req.token = token;

    next();
  } catch (error) {
    res.status(500).json({ message: 'Authentication error', error: error.message });
  }
};

/**
 * Verify MFA is completed for session
 */
export const verifyMFA = async (req, res, next) => {
  try {
    if (!req.session.twoFactorVerified) {
      return res.status(403).json({ message: 'Two-factor authentication required' });
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'MFA verification error', error: error.message });
  }
};

/**
 * Rate limiting middleware
 */
export const rateLimitMiddleware = (req, res, next) => {
  const key = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000;
  const maxRequests = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || 5);

  if (!req.app.locals.requestLog) {
    req.app.locals.requestLog = {};
  }

  if (!req.app.locals.requestLog[key]) {
    req.app.locals.requestLog[key] = [];
  }

  const userRequests = req.app.locals.requestLog[key];

  // Remove old requests
  const recentRequests = userRequests.filter((time) => now - time < windowMs);

  if (recentRequests.length >= maxRequests) {
    return res.status(429).json({
      message: 'Too many attempts. Please try again later.',
      retryAfter: Math.ceil((recentRequests[0] + windowMs - now) / 1000),
    });
  }

  recentRequests.push(now);
  req.app.locals.requestLog[key] = recentRequests;

  next();
};

/**
 * Error handling middleware
 */
export const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation error',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  if (err.name === 'MongoError' && err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      message: `${field} already exists`,
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  res.status(err.statusCode || 500).json({
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err : {},
  });
};

/**
 * Request logging middleware
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
  });

  next();
};
