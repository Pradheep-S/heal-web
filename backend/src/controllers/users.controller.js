import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { validateUserUpdate, validateListQuery } from '../utils/validators.js';
import { logger } from '../utils/logger.js';

/**
 * @desc    Get all users (admin only)
 * @route   GET /api/users
 * @access  Private (admin/superadmin)
 */
export const getUsers = asyncHandler(async (req, res) => {
  // Validate query parameters
  const { error, value } = validateListQuery(req.query);
  if (error) {
    throw new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR', {
      errors: error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }))
    });
  }

  const { page, limit, sort, search, status, role, state, district, subDistrict } = value;

  // Build query
  let query = {};

  // Apply role-based filtering
  if (req.user.role !== 'superadmin') {
    // Admin can only see users in their scope
    if (req.user.role === 'admin') {
      // Add any admin-specific filtering if needed
    }
  }

  // Apply status filter
  if (status !== 'all') {
    query.isActive = status === 'active';
  }

  // Apply role filter
  if (role) {
    query.role = role;
  }

  // Apply location filters
  if (state) query.state = state;
  if (district) query.district = district;
  if (subDistrict) query.subDistrict = subDistrict;

  // Apply search
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { 'profile.department': { $regex: search, $options: 'i' } }
    ];
  }

  // Calculate skip value for pagination
  const skip = (page - 1) * limit;

  // Build sort object
  let sortObj = { createdAt: -1 };
  if (sort) {
    const [field, order] = sort.split(':');
    sortObj = { [field]: order === 'desc' ? -1 : 1 };
  }

  // Execute query
  const [users, totalUsers] = await Promise.all([
    User.find(query)
      .select('-password -refreshToken')
      .populate('facilityId', 'name code type')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    User.countDocuments(query)
  ]);

  // Calculate pagination info
  const totalPages = Math.ceil(totalUsers / limit);

  res.json({
    success: true,
    data: {
      users,
      pagination: {
        currentPage: page,
        totalPages,
        totalUsers,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
});

/**
 * @desc    Get single user by ID
 * @route   GET /api/users/:id
 * @access  Private (admin/superadmin or own profile)
 */
export const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if user can access this profile
  if (req.user.role !== 'superadmin' && 
      req.user.role !== 'admin' && 
      req.user._id.toString() !== id) {
    throw new AppError('Access denied', 403, 'ACCESS_DENIED');
  }

  const user = await User.findById(id)
    .select('-password -refreshToken')
    .populate('facilityId', 'name code type address.district address.state');

  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  res.json({
    success: true,
    data: {
      user
    }
  });
});

/**
 * @desc    Create new user (admin only)
 * @route   POST /api/users
 * @access  Private (admin/superadmin)
 */
export const createUser = asyncHandler(async (req, res) => {
  // Validate input data
  const { error, value } = validateUserUpdate(req.body);
  if (error) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', {
      errors: error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }))
    });
  }

  // Check if email already exists
  const existingUser = await User.findOne({ email: value.email.toLowerCase() });
  if (existingUser) {
    throw new AppError('Email already exists', 400, 'DUPLICATE_EMAIL');
  }

  // Only superadmin can create admin/superadmin users
  if (['admin', 'superadmin'].includes(value.role) && req.user.role !== 'superadmin') {
    throw new AppError('Insufficient permissions to create admin users', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  // Set default password for admin-created users
  if (!value.password) {
    value.password = 'TempPass@123'; // Force password change on first login
  }

  // Create user
  const user = new User({
    ...value,
    metadata: {
      createdBy: req.user._id
    }
  });

  await user.save();

  // Log the creation
  await AuditLog.logAction({
    action: 'CREATE',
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
      notes: 'User created by admin',
      severity: 'MEDIUM'
    }
  });

  // Remove sensitive data from response
  const userResponse = user.toObject();
  delete userResponse.password;
  delete userResponse.refreshToken;

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: {
      user: userResponse
    }
  });
});

/**
 * @desc    Update user
 * @route   PUT /api/users/:id
 * @access  Private (admin/superadmin or own profile for limited fields)
 */
export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get current user data for audit log
  const currentUser = await User.findById(id);
  if (!currentUser) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  // Check permissions
  const isOwnProfile = req.user._id.toString() === id;
  const isAdmin = ['admin', 'superadmin'].includes(req.user.role);

  if (!isAdmin && !isOwnProfile) {
    throw new AppError('Access denied', 403, 'ACCESS_DENIED');
  }

  // Validate input data
  const { error, value } = validateUserUpdate(req.body);
  if (error) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', {
      errors: error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }))
    });
  }

  // For non-admin users, only allow certain fields to be updated
  if (!isAdmin) {
    const allowedFields = ['name', 'profile.phone', 'profile.department', 'profile.designation'];
    const updates = {};
    
    allowedFields.forEach(field => {
      if (field.includes('.')) {
        const [parent, child] = field.split('.');
        if (value[parent] && value[parent][child] !== undefined) {
          if (!updates[parent]) updates[parent] = {};
          updates[parent][child] = value[parent][child];
        }
      } else if (value[field] !== undefined) {
        updates[field] = value[field];
      }
    });
    
    Object.assign(value, updates);
  }

  // Only superadmin can update role to admin/superadmin
  if (value.role && ['admin', 'superadmin'].includes(value.role) && req.user.role !== 'superadmin') {
    throw new AppError('Insufficient permissions to assign admin roles', 403, 'INSUFFICIENT_PERMISSIONS');
  }

  // Update user
  const updatedUser = await User.findByIdAndUpdate(
    id,
    value,
    { 
      new: true, 
      runValidators: true 
    }
  ).select('-password -refreshToken');

  // Log the update
  await AuditLog.logAction({
    action: 'UPDATE',
    resource: {
      type: 'User',
      id: updatedUser._id,
      name: updatedUser.email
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
      before: currentUser.toObject(),
      after: value,
      fields: Object.keys(value)
    },
    metadata: {
      notes: isOwnProfile ? 'Profile self-update' : 'User updated by admin',
      severity: value.role ? 'HIGH' : 'MEDIUM'
    }
  });

  res.json({
    success: true,
    message: 'User updated successfully',
    data: {
      user: updatedUser
    }
  });
});

/**
 * @desc    Delete/Deactivate user
 * @route   DELETE /api/users/:id
 * @access  Private (superadmin only)
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Find user
  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  // Prevent self-deletion
  if (req.user._id.toString() === id) {
    throw new AppError('Cannot delete your own account', 400, 'SELF_DELETE_FORBIDDEN');
  }

  // Store user data for audit log
  const userData = user.toObject();

  // Soft delete by deactivating
  user.isActive = false;
  await user.save();

  // Log the deletion
  await AuditLog.logAction({
    action: 'DELETE',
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
      notes: 'User deactivated',
      severity: 'HIGH'
    }
  });

  res.json({
    success: true,
    message: 'User deactivated successfully'
  });
});

/**
 * @desc    Activate/Reactivate user
 * @route   PUT /api/users/:id/activate
 * @access  Private (admin/superadmin)
 */
export const activateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  user.isActive = true;
  await user.save();

  // Log the activation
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
      before: { isActive: false },
      after: { isActive: true },
      fields: ['isActive']
    },
    metadata: {
      notes: 'User activated',
      severity: 'MEDIUM'
    }
  });

  res.json({
    success: true,
    message: 'User activated successfully',
    data: {
      user: user.toObject()
    }
  });
});

/**
 * @desc    Get user statistics
 * @route   GET /api/users/stats
 * @access  Private (admin/superadmin)
 */
export const getUserStats = asyncHandler(async (req, res) => {
  const stats = await User.aggregate([
    {
      $group: {
        _id: null,
        totalUsers: { $sum: 1 },
        activeUsers: { $sum: { $cond: ['$isActive', 1, 0] } },
        inactiveUsers: { $sum: { $cond: ['$isActive', 0, 1] } },
        roleStats: {
          $push: '$role'
        }
      }
    },
    {
      $project: {
        _id: 0,
        totalUsers: 1,
        activeUsers: 1,
        inactiveUsers: 1,
        roleStats: 1
      }
    }
  ]);

  // Count users by role
  const roleCount = await User.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$role', count: { $sum: 1 } } }
  ]);

  // Count users by location
  const locationCount = await User.aggregate([
    { $match: { isActive: true } },
    { 
      $group: { 
        _id: { state: '$state', district: '$district' }, 
        count: { $sum: 1 } 
      } 
    }
  ]);

  res.json({
    success: true,
    data: {
      overview: stats[0] || { totalUsers: 0, activeUsers: 0, inactiveUsers: 0 },
      roleDistribution: roleCount,
      locationDistribution: locationCount
    }
  });
});

export default {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  activateUser,
  getUserStats
};