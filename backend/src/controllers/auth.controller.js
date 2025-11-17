import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { 
  generateAccessToken, 
  generateRefreshToken 
} from '../middleware/auth.js';
import { AppError, asyncHandler, handleDatabaseError } from '../middleware/errorHandler.js';
import { logger } from '../utils/logger.js';
import { validateSignup, validateLogin, validatePasswordReset } from '../utils/validators.js';

/**
 * @desc    Register a new user
 * @route   POST /api/auth/signup
 * @access  Public (but admin approval required for non-faculty roles)
 */
export const signup = asyncHandler(async (req, res) => {
  try {
    // Validate input data
    const { error, value } = validateSignup(req.body);
    if (error) {
      throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', {
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      });
    }

    const {
      name,
      email,
      password,
      role,
      facilityId,
      district,
      state,
      subDistrict,
      profile
    } = value;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new AppError('Email already registered', 400, 'DUPLICATE_USER');
    }

    // For faculty role, facility is required
    if (role === 'faculty' && !facilityId) {
      throw new AppError('Facility ID is required for faculty role', 400, 'MISSING_FACILITY');
    }

    // Create user data
    const userData = {
      name,
      email: email.toLowerCase(),
      password,
      role: role || 'faculty',
      district,
      state,
      subDistrict,
      profile: profile || {}
    };

    if (facilityId) {
      userData.facilityId = facilityId;
    }

    // Create new user
    const user = new User(userData);
    await user.save();

    // Log the signup
    await AuditLog.logAction({
      action: 'CREATE',
      resource: {
        type: 'User',
        id: user._id,
        name: user.email
      },
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name
      },
      session: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      metadata: {
        notes: 'New user registration',
        severity: 'MEDIUM'
      }
    });

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Email already exists', 400, 'DUPLICATE_EMAIL');
    }
    throw error;
  }
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  // Validate input data
  const { error, value } = validateLogin(req.body);
  if (error) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', {
      errors: error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }))
    });
  }

  const { email, password } = value;

  // Find user and include password field
  const user = await User.findOne({ email: email.toLowerCase() })
    .select('+password +refreshToken');

  // Check if user exists
  if (!user) {
    // Log failed login attempt
    await AuditLog.logAction({
      action: 'LOGIN',
      resource: { type: 'Auth' },
      user: { email: email.toLowerCase() },
      session: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      result: {
        success: false,
        error: { message: 'Invalid credentials' }
      },
      metadata: {
        severity: 'HIGH',
        notes: 'Failed login - user not found'
      }
    });

    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Check if account is active
  if (!user.isActive) {
    throw new AppError('Account is deactivated', 401, 'ACCOUNT_DEACTIVATED');
  }

  // Check if account is locked
  if (user.isLocked) {
    throw new AppError(
      'Account is temporarily locked due to multiple failed login attempts',
      423,
      'ACCOUNT_LOCKED'
    );
  }

  // Check password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    // Increment failed login attempts
    await user.incrementLoginAttempts();

    // Log failed login attempt
    await AuditLog.logAction({
      action: 'LOGIN',
      resource: { type: 'Auth' },
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name
      },
      session: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      },
      result: {
        success: false,
        error: { message: 'Invalid password' }
      },
      metadata: {
        severity: 'HIGH',
        notes: 'Failed login - invalid password'
      }
    });

    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Reset failed login attempts on successful login
  if (user.metadata.loginAttempts > 0) {
    user.metadata.loginAttempts = 0;
    user.metadata.lockUntil = undefined;
  }

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Save refresh token to user
  user.refreshToken = refreshToken;
  user.lastLogin = new Date();
  await user.save();

  // Log successful login
  await AuditLog.logAction({
    action: 'LOGIN',
    resource: { type: 'Auth' },
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name
    },
    session: {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    },
    metadata: {
      severity: 'LOW',
      notes: 'Successful login'
    }
  });

  // Remove sensitive fields from response
  const userResponse = user.toObject();
  delete userResponse.password;
  delete userResponse.refreshToken;

  // Set cookie options
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  };

  res
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        accessToken,
        refreshToken
      }
    });
});

/**
 * @desc    Refresh access token
 * @route   POST /api/auth/refresh
 * @access  Private (refresh token required)
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: clientRefreshToken } = req.body;

  if (!clientRefreshToken) {
    throw new AppError('Refresh token required', 401, 'MISSING_REFRESH_TOKEN');
  }

  // User is already validated by refreshTokenMiddleware
  const user = req.user;

  // Generate new access token
  const newAccessToken = generateAccessToken(user);
  
  // Optionally generate new refresh token for rotation
  const newRefreshToken = generateRefreshToken(user);
  
  // Update user's refresh token
  user.refreshToken = newRefreshToken;
  await user.save();

  // Set new cookies
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };

  res
    .cookie('accessToken', newAccessToken, cookieOptions)
    .cookie('refreshToken', newRefreshToken, cookieOptions)
    .json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      }
    });
});

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = asyncHandler(async (req, res) => {
  // Clear refresh token from database
  await User.findByIdAndUpdate(req.user._id, {
    $unset: { refreshToken: 1 }
  });

  // Log logout
  await AuditLog.logAction({
    action: 'LOGOUT',
    resource: { type: 'Auth' },
    user: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role,
      name: req.user.name
    },
    session: {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    },
    metadata: {
      severity: 'LOW',
      notes: 'User logout'
    }
  });

  // Clear cookies
  res
    .clearCookie('accessToken')
    .clearCookie('refreshToken')
    .json({
      success: true,
      message: 'Logout successful'
    });
});

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = asyncHandler(async (req, res) => {
  // User is already attached to request by auth middleware
  const user = req.user;

  res.json({
    success: true,
    data: {
      user
    }
  });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const allowedUpdates = ['name', 'profile.phone', 'profile.department', 'profile.designation'];
  const updates = {};

  // Filter allowed updates
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid updates provided', 400, 'NO_VALID_UPDATES');
  }

  // Get current user data for audit log
  const beforeData = await User.findById(req.user._id).select(allowedUpdates);

  // Update user
  const user = await User.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true, runValidators: true }
  ).select('-password -refreshToken');

  // Log the update
  await AuditLog.logAction({
    action: 'UPDATE',
    resource: {
      type: 'User',
      id: user._id,
      name: user.email
    },
    user: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role,
      name: req.user.name
    },
    session: {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    },
    changes: {
      before: beforeData.toObject(),
      after: updates,
      fields: Object.keys(updates)
    },
    metadata: {
      severity: 'LOW',
      notes: 'Profile update'
    }
  });

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user
    }
  });
});

/**
 * @desc    Change password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required', 400, 'MISSING_PASSWORDS');
  }

  if (newPassword.length < 8) {
    throw new AppError('New password must be at least 8 characters long', 400, 'INVALID_PASSWORD');
  }

  // Get user with password
  const user = await User.findById(req.user._id).select('+password');

  // Check current password
  const isCurrentPasswordValid = await user.comparePassword(currentPassword);
  if (!isCurrentPasswordValid) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // Log password change
  await AuditLog.logAction({
    action: 'PASSWORD_CHANGE',
    resource: {
      type: 'User',
      id: user._id,
      name: user.email
    },
    user: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role,
      name: req.user.name
    },
    session: {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    },
    metadata: {
      severity: 'MEDIUM',
      notes: 'Password changed by user'
    }
  });

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
});

/**
 * @desc    Request password reset
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    throw new AppError('Email is required', 400, 'MISSING_EMAIL');
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  
  // Don't reveal whether email exists or not for security
  if (!user) {
    return res.json({
      success: true,
      message: 'If the email exists, a password reset link has been sent'
    });
  }

  // In a real application, you would:
  // 1. Generate a password reset token
  // 2. Save it to the user record with expiry
  // 3. Send an email with the reset link
  // For now, we'll just log the request

  await AuditLog.logAction({
    action: 'PASSWORD_RESET',
    resource: { type: 'Auth' },
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name
    },
    session: {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    },
    metadata: {
      severity: 'MEDIUM',
      notes: 'Password reset requested'
    }
  });

  res.json({
    success: true,
    message: 'If the email exists, a password reset link has been sent'
  });
});

/**
 * @desc    Verify email (placeholder)
 * @route   POST /api/auth/verify-email
 * @access  Public
 */
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    throw new AppError('Verification token is required', 400, 'MISSING_TOKEN');
  }

  // Placeholder implementation
  // In a real application, you would verify the token and mark email as verified

  res.json({
    success: true,
    message: 'Email verification feature coming soon'
  });
});

export default {
  signup,
  login,
  refreshToken,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyEmail
};