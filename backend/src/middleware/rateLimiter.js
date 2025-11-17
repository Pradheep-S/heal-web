import rateLimit from 'express-rate-limit';
import { logger } from '../utils/logger.js';
import { config } from '../config/env.js';

/**
 * Rate limiting configurations for different endpoints and user types
 */

// General rate limiter for all API endpoints
export const generalRateLimiter = rateLimit({
  windowMs: config.rateLimitWindow * 60 * 1000, // Default: 15 minutes
  max: config.rateLimitMax, // Default: 100 requests per window
  message: {
    error: 'Too many requests',
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: config.rateLimitWindow * 60
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}, URL: ${req.url}`);
    res.status(429).json({
      error: 'Too many requests',
      message: 'Rate limit exceeded. Please try again later.',
      retryAfter: Math.ceil(config.rateLimitWindow * 60)
    });
  },
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.url === '/health';
  },
  keyGenerator: (req) => {
    // Use IP address as default key
    return req.ip;
  }
});

// Strict rate limiter for authentication endpoints
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  skipSuccessfulRequests: true, // Don't count successful requests
  message: {
    error: 'Too many authentication attempts',
    message: 'Too many login attempts from this IP, please try again after 15 minutes.',
    retryAfter: 15 * 60
  },
  handler: (req, res) => {
    logger.warn(`Auth rate limit exceeded for IP: ${req.ip}, Email: ${req.body?.email}`);
    res.status(429).json({
      error: 'Too many authentication attempts',
      message: 'Too many login attempts. Please try again after 15 minutes.',
      retryAfter: 15 * 60
    });
  },
  keyGenerator: (req) => {
    // Use combination of IP and email for auth endpoints
    return `${req.ip}:${req.body?.email || 'no-email'}`;
  }
});

// Rate limiter for password reset requests
export const passwordResetRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 password reset requests per hour
  message: {
    error: 'Too many password reset attempts',
    message: 'Too many password reset requests. Please try again after an hour.',
    retryAfter: 60 * 60
  },
  keyGenerator: (req) => {
    return `${req.ip}:${req.body?.email || 'no-email'}:password-reset`;
  }
});

// Rate limiter for file uploads
export const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 uploads per hour per user
  message: {
    error: 'Upload limit exceeded',
    message: 'Too many file uploads. Please try again later.',
    retryAfter: 60 * 60
  },
  keyGenerator: (req) => {
    return `${req.ip}:${req.user?.id || 'anonymous'}:upload`;
  }
});

// Rate limiter for data export requests
export const exportRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5, // 5 exports per 10 minutes
  message: {
    error: 'Export limit exceeded',
    message: 'Too many export requests. Please wait before requesting another export.',
    retryAfter: 10 * 60
  },
  keyGenerator: (req) => {
    return `${req.user?.id || req.ip}:export`;
  }
});

// Rate limiter for chat/AI requests
export const chatRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100, // 100 chat messages per hour
  message: {
    error: 'Chat limit exceeded',
    message: 'Too many chat requests. Please wait before sending more messages.',
    retryAfter: 60 * 60
  },
  keyGenerator: (req) => {
    return `${req.user?.id || req.ip}:chat`;
  }
});

// Rate limiter for search operations
export const searchRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 100, // 100 searches per 5 minutes
  message: {
    error: 'Search limit exceeded',
    message: 'Too many search requests. Please wait before searching again.',
    retryAfter: 5 * 60
  },
  keyGenerator: (req) => {
    return `${req.user?.id || req.ip}:search`;
  }
});

// Dynamic rate limiter based on user role
export const createRoleBasedRateLimiter = (config) => {
  return rateLimit({
    windowMs: config.windowMs || 15 * 60 * 1000,
    max: (req) => {
      const userRole = req.user?.role;
      
      // Different limits based on role
      const roleLimits = {
        faculty: config.faculty || 50,
        sub_district: config.sub_district || 100,
        district: config.district || 200,
        state: config.state || 300,
        admin: config.admin || 500,
        superadmin: config.superadmin || 1000
      };
      
      return roleLimits[userRole] || config.default || 50;
    },
    message: (req) => ({
      error: 'Rate limit exceeded',
      message: `Rate limit exceeded for ${req.user?.role || 'your'} role. Please try again later.`,
      retryAfter: Math.ceil(config.windowMs / 1000)
    }),
    keyGenerator: (req) => {
      return `${req.user?.id || req.ip}:${req.user?.role || 'anonymous'}`;
    }
  });
};

// Rate limiter for performance data entry
export const performanceEntryRateLimiter = createRoleBasedRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  faculty: 20, // Faculty can enter 20 performance entries per hour
  sub_district: 50,
  district: 100,
  state: 200,
  admin: 500,
  superadmin: 1000,
  default: 10
});

// Rate limiter for user management operations
export const userManagementRateLimiter = createRoleBasedRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  admin: 50,
  superadmin: 100,
  default: 0 // Only admin and superadmin can manage users
});

// Custom rate limiter for specific operations
export const createCustomRateLimiter = (options = {}) => {
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000,
    max: options.max || 100,
    message: options.message || {
      error: 'Rate limit exceeded',
      message: 'Too many requests. Please try again later.',
      retryAfter: Math.ceil((options.windowMs || 15 * 60 * 1000) / 1000)
    },
    keyGenerator: options.keyGenerator || ((req) => req.ip),
    skip: options.skip,
    handler: (req, res) => {
      const message = typeof options.message === 'function' 
        ? options.message(req) 
        : options.message || {
            error: 'Rate limit exceeded',
            message: 'Too many requests. Please try again later.'
          };
      
      logger.warn(`Custom rate limit exceeded: ${req.url} - ${req.ip}`);
      res.status(429).json(message);
    }
  });
};

// Progressive rate limiting (increases restriction after violations)
export const createProgressiveRateLimiter = (baseConfig) => {
  const violationCounts = new Map();
  
  return rateLimit({
    windowMs: baseConfig.windowMs || 15 * 60 * 1000,
    max: (req) => {
      const key = req.ip;
      const violations = violationCounts.get(key) || 0;
      
      // Reduce limit based on previous violations
      const baseLimit = baseConfig.max || 100;
      const reduction = violations * (baseConfig.reductionFactor || 0.2);
      
      return Math.max(Math.floor(baseLimit * (1 - reduction)), baseConfig.minLimit || 10);
    },
    onLimitReached: (req) => {
      const key = req.ip;
      const current = violationCounts.get(key) || 0;
      violationCounts.set(key, current + 1);
      
      logger.warn(`Progressive rate limit violation #${current + 1} for IP: ${key}`);
      
      // Clean up old violations after 24 hours
      setTimeout(() => {
        const violations = violationCounts.get(key) || 0;
        if (violations > 0) {
          violationCounts.set(key, violations - 1);
        }
      }, 24 * 60 * 60 * 1000);
    },
    keyGenerator: (req) => req.ip
  });
};

// Middleware to log rate limit information
export const rateLimitLogger = (req, res, next) => {
  // Add rate limit headers to response for monitoring
  res.on('finish', () => {
    const remaining = res.get('RateLimit-Remaining');
    const limit = res.get('RateLimit-Limit');
    const reset = res.get('RateLimit-Reset');
    
    if (remaining !== undefined && limit !== undefined) {
      logger.debug(`Rate limit info for ${req.ip}: ${remaining}/${limit} remaining, reset at ${reset}`);
    }
  });
  
  next();
};

// Bypass rate limiting for specific conditions
export const bypassRateLimit = (conditions = {}) => {
  return (req, res, next) => {
    let shouldBypass = false;
    
    // Bypass for specific IPs (whitelist)
    if (conditions.whitelistedIPs && conditions.whitelistedIPs.includes(req.ip)) {
      shouldBypass = true;
    }
    
    // Bypass for specific user roles
    if (conditions.whitelistedRoles && req.user && conditions.whitelistedRoles.includes(req.user.role)) {
      shouldBypass = true;
    }
    
    // Bypass for specific user IDs
    if (conditions.whitelistedUsers && req.user && conditions.whitelistedUsers.includes(req.user.id)) {
      shouldBypass = true;
    }
    
    // Bypass for specific paths
    if (conditions.whitelistedPaths && conditions.whitelistedPaths.some(path => req.path.includes(path))) {
      shouldBypass = true;
    }
    
    if (shouldBypass) {
      logger.debug(`Rate limiting bypassed for ${req.ip} on ${req.path}`);
      req.skipRateLimit = true;
    }
    
    next();
  };
};

export default {
  generalRateLimiter,
  authRateLimiter,
  passwordResetRateLimiter,
  uploadRateLimiter,
  exportRateLimiter,
  chatRateLimiter,
  searchRateLimiter,
  performanceEntryRateLimiter,
  userManagementRateLimiter,
  createRoleBasedRateLimiter,
  createCustomRateLimiter,
  createProgressiveRateLimiter,
  rateLimitLogger,
  bypassRateLimit
};