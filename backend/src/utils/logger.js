import winston from 'winston';
import path from 'path';
import { config } from '../config/env.js';

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

// Tell winston to use these colors
winston.addColors(colors);

// Define the format for logs
const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.errors({ stack: true }),
  winston.format.colorize({ all: true }),
  winston.format.printf((info) => {
    const { timestamp, level, message, stack, ...meta } = info;
    
    // Format the main message
    let log = `${timestamp} [${level}]: ${message}`;
    
    // Add stack trace if it exists
    if (stack) {
      log += `\n${stack}`;
    }
    
    // Add metadata if it exists
    if (Object.keys(meta).length > 0) {
      log += `\n${JSON.stringify(meta, null, 2)}`;
    }
    
    return log;
  })
);

// Define transports
const transports = [
  // Console transport for development
  new winston.transports.Console({
    level: config.nodeEnv === 'development' ? 'debug' : 'info',
    format: winston.format.combine(
      winston.format.colorize({ all: true }),
      winston.format.simple()
    )
  }),
  
  // File transport for errors
  new winston.transports.File({
    filename: 'logs/error.log',
    level: 'error',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
    maxsize: 5242880, // 5MB
    maxFiles: 5
  }),
  
  // File transport for all logs
  new winston.transports.File({
    filename: 'logs/combined.log',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
    maxsize: 5242880, // 5MB
    maxFiles: 5
  })
];

// Create the logger
const logger = winston.createLogger({
  level: config.logLevel || 'info',
  levels,
  format,
  transports,
  exceptionHandlers: [
    new winston.transports.File({ filename: 'logs/exceptions.log' })
  ],
  rejectionHandlers: [
    new winston.transports.File({ filename: 'logs/rejections.log' })
  ]
});

// If we're not in production, log to console with colors
if (config.nodeEnv !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple(),
      winston.format.printf((info) => {
        const { timestamp, level, message, ...meta } = info;
        return `${level}: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
      })
    )
  }));
}

// Morgan integration for HTTP request logging
export const httpLogStream = {
  write: (message) => {
    logger.http(message.trim());
  }
};

// Helper functions for structured logging
export const logError = (message, error, context = {}) => {
  logger.error(message, {
    error: {
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
      code: error?.code
    },
    context
  });
};

export const logInfo = (message, data = {}) => {
  logger.info(message, data);
};

export const logWarn = (message, data = {}) => {
  logger.warn(message, data);
};

export const logDebug = (message, data = {}) => {
  logger.debug(message, data);
};

// Audit logging helpers
export const logAuditEvent = (event, user, resource, details = {}) => {
  logger.info('AUDIT_EVENT', {
    event,
    user: {
      id: user?.id,
      email: user?.email,
      role: user?.role
    },
    resource,
    details,
    timestamp: new Date().toISOString()
  });
};

// Security event logging
export const logSecurityEvent = (event, details = {}) => {
  logger.warn('SECURITY_EVENT', {
    event,
    details,
    timestamp: new Date().toISOString()
  });
};

// Performance logging
export const logPerformance = (operation, duration, details = {}) => {
  logger.info('PERFORMANCE', {
    operation,
    duration,
    details,
    timestamp: new Date().toISOString()
  });
};

// Database operation logging
export const logDatabaseOperation = (operation, collection, duration = null, error = null) => {
  const level = error ? 'error' : 'debug';
  logger[level]('DATABASE_OPERATION', {
    operation,
    collection,
    duration,
    error: error ? {
      name: error.name,
      message: error.message
    } : null,
    timestamp: new Date().toISOString()
  });
};

// API request logging
export const logAPIRequest = (method, url, statusCode, duration, user = null) => {
  logger.http('API_REQUEST', {
    method,
    url,
    statusCode,
    duration,
    user: user ? {
      id: user.id,
      email: user.email,
      role: user.role
    } : null,
    timestamp: new Date().toISOString()
  });
};

// File operation logging
export const logFileOperation = (operation, filename, size = null, error = null) => {
  const level = error ? 'error' : 'info';
  logger[level]('FILE_OPERATION', {
    operation,
    filename,
    size,
    error: error ? {
      name: error.name,
      message: error.message,
      code: error.code
    } : null,
    timestamp: new Date().toISOString()
  });
};

// Chat operation logging
export const logChatOperation = (operation, user, details = {}) => {
  logger.info('CHAT_OPERATION', {
    operation,
    user: {
      id: user?.id,
      email: user?.email,
      role: user?.role
    },
    details,
    timestamp: new Date().toISOString()
  });
};

// Business logic logging
export const logBusinessEvent = (event, data = {}) => {
  logger.info('BUSINESS_EVENT', {
    event,
    data,
    timestamp: new Date().toISOString()
  });
};

// Health check logging
export const logHealthCheck = (service, status, details = {}) => {
  const level = status === 'healthy' ? 'debug' : 'warn';
  logger[level]('HEALTH_CHECK', {
    service,
    status,
    details,
    timestamp: new Date().toISOString()
  });
};

// Performance metrics logging
export const createTimerLogger = (operation, context = {}) => {
  const start = process.hrtime.bigint();
  
  return {
    end: (additionalContext = {}) => {
      const end = process.hrtime.bigint();
      const duration = Number(end - start) / 1000000; // Convert to milliseconds
      
      logPerformance(operation, duration, {
        ...context,
        ...additionalContext
      });
      
      return duration;
    }
  };
};

// Express middleware for request logging
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  // Log request start
  logger.http(`${req.method} ${req.url} - ${req.ip}`, {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    user: req.user ? {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role
    } : null
  });
  
  // Hook into response to log completion
  res.on('finish', () => {
    const duration = Date.now() - start;
    logAPIRequest(req.method, req.url, res.statusCode, duration, req.user);
  });
  
  next();
};

export { logger };
export default logger;