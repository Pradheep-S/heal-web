import { logger } from '../utils/logger.js';

/**
 * Global error handling middleware
 * Handles all errors and provides consistent error responses
 */
export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  logger.error(`Error ${error.statusCode || 500}: ${error.message}`, {
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    user: req.user?.email || 'anonymous'
  });

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = {
      statusCode: 404,
      message,
      type: 'CAST_ERROR'
    };
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    const field = Object.keys(err.keyValue)[0];
    error = {
      statusCode: 400,
      message: `Duplicate value for field: ${field}`,
      type: 'DUPLICATE_ERROR',
      field
    };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = {
      statusCode: 400,
      message,
      type: 'VALIDATION_ERROR',
      errors: Object.keys(err.errors).map(key => ({
        field: key,
        message: err.errors[key].message,
        value: err.errors[key].value
      }))
    };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = {
      statusCode: 401,
      message: 'Invalid token',
      type: 'JWT_ERROR'
    };
  }

  if (err.name === 'TokenExpiredError') {
    error = {
      statusCode: 401,
      message: 'Token expired',
      type: 'JWT_EXPIRED'
    };
  }

  // Multer file upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    error = {
      statusCode: 400,
      message: 'File size too large',
      type: 'FILE_SIZE_ERROR'
    };
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    error = {
      statusCode: 400,
      message: 'Too many files uploaded',
      type: 'FILE_COUNT_ERROR'
    };
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    error = {
      statusCode: 400,
      message: 'Unexpected file field',
      type: 'UNEXPECTED_FILE_ERROR'
    };
  }

  // Rate limiting error (from express-rate-limit)
  if (err.statusCode === 429) {
    error = {
      statusCode: 429,
      message: 'Too many requests, please try again later',
      type: 'RATE_LIMIT_ERROR',
      retryAfter: err.retryAfter
    };
  }

  // Database connection errors
  if (err.name === 'MongoNetworkError' || err.name === 'MongooseServerSelectionError') {
    error = {
      statusCode: 503,
      message: 'Database connection error',
      type: 'DATABASE_ERROR'
    };
  }

  // OpenAI API errors
  if (err.type === 'openai_error') {
    error = {
      statusCode: 503,
      message: 'AI service temporarily unavailable',
      type: 'AI_SERVICE_ERROR'
    };
  }

  // File system errors
  if (err.code === 'ENOENT') {
    error = {
      statusCode: 404,
      message: 'File not found',
      type: 'FILE_NOT_FOUND'
    };
  }

  if (err.code === 'EACCES' || err.code === 'EPERM') {
    error = {
      statusCode: 500,
      message: 'File permission error',
      type: 'FILE_PERMISSION_ERROR'
    };
  }

  // Default error
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal server error';

  const response = {
    success: false,
    error: {
      type: error.type || 'INTERNAL_ERROR',
      message,
      ...(process.env.NODE_ENV === 'development' && {
        stack: err.stack
      })
    }
  };

  // Add additional error data if available
  if (error.errors) response.error.details = error.errors;
  if (error.field) response.error.field = error.field;
  if (error.retryAfter) response.error.retryAfter = error.retryAfter;

  res.status(statusCode).json(response);
};

/**
 * Handle 404 errors for undefined routes
 */
export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found - ${req.originalUrl}`);
  error.statusCode = 404;
  error.type = 'NOT_FOUND';
  next(error);
};

/**
 * Async wrapper to catch errors in async route handlers
 */
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Custom error class for application-specific errors
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, type = 'APP_ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.type = type;
    this.details = details;
    this.isOperational = true; // Marks this as an operational error
    
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Validation error handler
 */
export const validationErrorHandler = (errors) => {
  const formattedErrors = errors.array().map(error => ({
    field: error.path || error.param,
    message: error.msg,
    value: error.value,
    location: error.location
  }));
  
  throw new AppError(
    'Validation failed',
    400,
    'VALIDATION_ERROR',
    { errors: formattedErrors }
  );
};

/**
 * Database error handler
 */
export const handleDatabaseError = (error, operation = 'database operation') => {
  logger.error(`Database error during ${operation}:`, error);
  
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];
    throw new AppError(
      `Duplicate value for ${field}`,
      400,
      'DUPLICATE_ERROR',
      { field, value: error.keyValue[field] }
    );
  }
  
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(err => ({
      field: err.path,
      message: err.message,
      value: err.value
    }));
    
    throw new AppError(
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      { errors }
    );
  }
  
  if (error.name === 'CastError') {
    throw new AppError(
      'Invalid ID format',
      400,
      'CAST_ERROR',
      { field: error.path, value: error.value }
    );
  }
  
  // Generic database error
  throw new AppError(
    'Database operation failed',
    500,
    'DATABASE_ERROR'
  );
};

/**
 * File operation error handler
 */
export const handleFileError = (error, operation = 'file operation') => {
  logger.error(`File error during ${operation}:`, error);
  
  if (error.code === 'ENOENT') {
    throw new AppError(
      'File not found',
      404,
      'FILE_NOT_FOUND'
    );
  }
  
  if (error.code === 'EACCES' || error.code === 'EPERM') {
    throw new AppError(
      'File permission denied',
      500,
      'FILE_PERMISSION_ERROR'
    );
  }
  
  if (error.code === 'ENOSPC') {
    throw new AppError(
      'Insufficient disk space',
      500,
      'DISK_SPACE_ERROR'
    );
  }
  
  throw new AppError(
    'File operation failed',
    500,
    'FILE_ERROR'
  );
};

/**
 * External API error handler
 */
export const handleExternalAPIError = (error, service = 'external service') => {
  logger.error(`External API error from ${service}:`, error);
  
  if (error.response) {
    // API responded with error status
    const status = error.response.status;
    const message = error.response.data?.message || `${service} API error`;
    
    if (status >= 400 && status < 500) {
      throw new AppError(
        `${service} API client error: ${message}`,
        502,
        'EXTERNAL_API_CLIENT_ERROR'
      );
    }
    
    if (status >= 500) {
      throw new AppError(
        `${service} API server error`,
        503,
        'EXTERNAL_API_SERVER_ERROR'
      );
    }
  }
  
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    throw new AppError(
      `Cannot connect to ${service}`,
      503,
      'EXTERNAL_API_CONNECTION_ERROR'
    );
  }
  
  if (error.code === 'ETIMEDOUT') {
    throw new AppError(
      `${service} request timeout`,
      504,
      'EXTERNAL_API_TIMEOUT'
    );
  }
  
  throw new AppError(
    `${service} unavailable`,
    503,
    'EXTERNAL_API_ERROR'
  );
};

/**
 * Permission error handler
 */
export const handlePermissionError = (user, action, resource) => {
  logger.warn(`Permission denied: ${user?.email} attempted ${action} on ${resource}`);
  
  throw new AppError(
    `Permission denied for ${action} on ${resource}`,
    403,
    'PERMISSION_DENIED',
    {
      user: user?.email,
      role: user?.role,
      action,
      resource
    }
  );
};

/**
 * Rate limit error handler
 */
export const handleRateLimitError = (limit, windowMs, identifier = 'IP') => {
  logger.warn(`Rate limit exceeded for ${identifier}`);
  
  throw new AppError(
    `Rate limit exceeded: ${limit} requests per ${windowMs/1000} seconds`,
    429,
    'RATE_LIMIT_ERROR',
    {
      limit,
      windowMs,
      identifier,
      retryAfter: Math.ceil(windowMs / 1000)
    }
  );
};

/**
 * Development error response (with stack trace)
 */
const sendErrorDev = (err, res) => {
  res.status(err.statusCode || 500).json({
    success: false,
    error: {
      type: err.type || 'INTERNAL_ERROR',
      message: err.message,
      stack: err.stack,
      details: err.details
    }
  });
};

/**
 * Production error response (sanitized)
 */
const sendErrorProd = (err, res) => {
  // Operational errors: send message to client
  if (err.isOperational) {
    res.status(err.statusCode || 500).json({
      success: false,
      error: {
        type: err.type || 'OPERATIONAL_ERROR',
        message: err.message,
        ...(err.details && { details: err.details })
      }
    });
  } else {
    // Programming or unknown errors: don't leak error details
    logger.error('Unexpected error:', err);
    
    res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: 'Something went wrong!'
      }
    });
  }
};

export default {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError,
  validationErrorHandler,
  handleDatabaseError,
  handleFileError,
  handleExternalAPIError,
  handlePermissionError,
  handleRateLimitError
};