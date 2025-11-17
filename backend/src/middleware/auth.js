import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

// Main authentication middleware
export const authMiddleware = async (req, res, next) => {
  try {
    const token = extractToken(req);
    
    if (!token) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'No token provided'
      });
    }
    
    // Verify JWT token
    const decoded = jwt.verify(token, config.jwtSecret);
    
    // Get user from database
    const user = await User.findById(decoded.userId).select('-password -refreshToken');
    
    if (!user) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Invalid token - user not found'
      });
    }
    
    if (!user.isActive) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Account is deactivated'
      });
    }
    
    // Check if account is locked
    if (user.isLocked) {
      return res.status(423).json({
        error: 'Account locked',
        message: 'Account is temporarily locked due to multiple failed login attempts'
      });
    }
    
    // Add user to request object
    req.user = user;
    req.token = token;
    
    // Update last activity
    user.lastLogin = new Date();
    await user.save();
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Token expired'
      });
    }
    
    logger.error('Auth middleware error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Authentication failed'
    });
  }
};

// Optional authentication middleware (doesn't fail if no token)
export const optionalAuthMiddleware = async (req, res, next) => {
  try {
    const token = extractToken(req);
    
    if (token) {
      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.userId).select('-password -refreshToken');
      
      if (user && user.isActive && !user.isLocked) {
        req.user = user;
        req.token = token;
      }
    }
    
    next();
  } catch (error) {
    // Ignore errors in optional auth - just proceed without user
    logger.debug('Optional auth middleware - no valid token found');
    next();
  }
};

// Refresh token middleware
export const refreshTokenMiddleware = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Refresh token required'
      });
    }
    
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, config.jwtRefreshSecret);
    
    // Get user and check if refresh token matches
    const user = await User.findById(decoded.userId).select('+refreshToken');
    
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Invalid refresh token'
      });
    }
    
    if (!user.isActive) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Account is deactivated'
      });
    }
    
    req.user = user;
    req.refreshToken = refreshToken;
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Access denied',
        message: 'Invalid refresh token'
      });
    }
    
    logger.error('Refresh token middleware error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Token refresh failed'
    });
  }
};

// Admin authentication middleware
export const adminAuthMiddleware = async (req, res, next) => {
  try {
    // First run regular auth
    await authMiddleware(req, res, () => {
      // Check if user has admin privileges
      if (!['admin', 'superadmin'].includes(req.user.role)) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Admin access required'
        });
      }
      
      next();
    });
  } catch (error) {
    logger.error('Admin auth middleware error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Admin authentication failed'
    });
  }
};

// Super admin authentication middleware
export const superAdminAuthMiddleware = async (req, res, next) => {
  try {
    // First run regular auth
    await authMiddleware(req, res, () => {
      // Check if user is super admin
      if (req.user.role !== 'superadmin') {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Super admin access required'
        });
      }
      
      next();
    });
  } catch (error) {
    logger.error('Super admin auth middleware error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Super admin authentication failed'
    });
  }
};

// Extract token from request headers or cookies
const extractToken = (req) => {
  let token = null;
  
  // Check Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.substring(7);
  }
  
  // Check cookies as fallback
  if (!token && req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }
  
  return token;
};

// Generate access token
export const generateAccessToken = (user) => {
  return jwt.sign(
    { 
      userId: user._id,
      email: user.email,
      role: user.role
    },
    config.jwtSecret,
    { 
      expiresIn: config.jwtExpiresIn,
      issuer: 'heal-api',
      audience: 'heal-app'
    }
  );
};

// Generate refresh token
export const generateRefreshToken = (user) => {
  return jwt.sign(
    { 
      userId: user._id,
      type: 'refresh'
    },
    config.jwtRefreshSecret,
    { 
      expiresIn: config.jwtRefreshExpiresIn,
      issuer: 'heal-api',
      audience: 'heal-app'
    }
  );
};

// Verify token without middleware (utility function)
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (error) {
    return null;
  }
};

// Check if token is expired
export const isTokenExpired = (token) => {
  try {
    const decoded = jwt.decode(token);
    return decoded.exp < Date.now() / 1000;
  } catch (error) {
    return true;
  }
};

// Extract user info from token without database lookup
export const getUserFromToken = (token) => {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role
    };
  } catch (error) {
    return null;
  }
};

export default {
  authMiddleware,
  optionalAuthMiddleware,
  refreshTokenMiddleware,
  adminAuthMiddleware,
  superAdminAuthMiddleware,
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  isTokenExpired,
  getUserFromToken
};