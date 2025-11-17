import { logger } from '../utils/logger.js';

/**
 * Role-Based Access Control (RBAC) Middleware
 * Manages permissions based on user roles and hierarchical access
 */

// Role hierarchy levels
const ROLE_HIERARCHY = {
  faculty: 1,
  sub_district: 2,
  district: 3,
  state: 4,
  admin: 5,
  superadmin: 6
};

// Permission definitions for different actions
const PERMISSIONS = {
  // Facility permissions
  'facility.create': ['faculty', 'admin', 'superadmin'],
  'facility.read': ['faculty', 'sub_district', 'district', 'state', 'admin', 'superadmin'],
  'facility.update': ['faculty', 'admin', 'superadmin'],
  'facility.delete': ['admin', 'superadmin'],
  'facility.approve': ['sub_district', 'district', 'state', 'admin', 'superadmin'],
  
  // Performance Entry permissions
  'performance.create': ['faculty'],
  'performance.read': ['faculty', 'sub_district', 'district', 'state', 'admin', 'superadmin'],
  'performance.update': ['faculty'],
  'performance.delete': ['faculty', 'admin', 'superadmin'],
  'performance.approve': ['sub_district', 'district', 'state', 'admin', 'superadmin'],
  'performance.submit': ['faculty'],
  
  // User management permissions
  'user.create': ['admin', 'superadmin'],
  'user.read': ['admin', 'superadmin'],
  'user.update': ['admin', 'superadmin'],
  'user.delete': ['superadmin'],
  'user.role_change': ['superadmin'],
  'user.activate': ['admin', 'superadmin'],
  
  // Report permissions
  'report.create': ['sub_district', 'district', 'state', 'admin', 'superadmin'],
  'report.read': ['faculty', 'sub_district', 'district', 'state', 'admin', 'superadmin'],
  'report.export': ['district', 'state', 'admin', 'superadmin'],
  
  // Chat and document permissions
  'chat.use': ['faculty', 'sub_district', 'district', 'state', 'admin', 'superadmin'],
  'document.upload': ['sub_district', 'district', 'state', 'admin', 'superadmin'],
  'document.manage': ['admin', 'superadmin'],
  
  // Audit log permissions
  'audit.read': ['admin', 'superadmin'],
  'audit.export': ['superadmin'],
  
  // System administration
  'system.configure': ['superadmin'],
  'system.backup': ['superadmin'],
  'system.monitor': ['admin', 'superadmin']
};

/**
 * Check if user has permission for a specific action
 * @param {string} permission - Permission to check (e.g., 'facility.create')
 * @param {Array<string>} allowedRoles - Array of roles that can perform this action (optional, overrides default)
 */
export const requirePermission = (permission, allowedRoles = null) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Authentication required'
        });
      }
      
      const userRole = req.user.role;
      const roles = allowedRoles || PERMISSIONS[permission];
      
      if (!roles) {
        logger.error(`Unknown permission: ${permission}`);
        return res.status(500).json({
          error: 'Internal server error',
          message: 'Permission configuration error'
        });
      }
      
      if (!roles.includes(userRole)) {
        logger.warn(`Access denied for user ${req.user.email} (${userRole}) to permission ${permission}`);
        return res.status(403).json({
          error: 'Forbidden',
          message: `Insufficient permissions for ${permission}`
        });
      }
      
      // Add permission info to request
      req.permission = permission;
      req.userRole = userRole;
      
      next();
    } catch (error) {
      logger.error('Permission middleware error:', error);
      res.status(500).json({
        error: 'Internal server error',
        message: 'Permission check failed'
      });
    }
  };
};

/**
 * Check if user has minimum role level
 * @param {string} minimumRole - Minimum required role
 */
export const requireMinimumRole = (minimumRole) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Authentication required'
        });
      }
      
      const userLevel = ROLE_HIERARCHY[req.user.role];
      const requiredLevel = ROLE_HIERARCHY[minimumRole];
      
      if (!userLevel || !requiredLevel) {
        return res.status(500).json({
          error: 'Internal server error',
          message: 'Invalid role configuration'
        });
      }
      
      if (userLevel < requiredLevel) {
        return res.status(403).json({
          error: 'Forbidden',
          message: `Minimum role required: ${minimumRole}`
        });
      }
      
      next();
    } catch (error) {
      logger.error('Role level middleware error:', error);
      res.status(500).json({
        error: 'Internal server error',
        message: 'Role check failed'
      });
    }
  };
};

/**
 * Check location-based access control
 * Users can only access data from their jurisdiction or below
 */
export const requireLocationAccess = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }
    
    // Superadmin and admin have access to all locations
    if (['superadmin', 'admin'].includes(req.user.role)) {
      return next();
    }
    
    // Extract location from request (query params, body, or URL params)
    const requestedLocation = {
      state: req.query.state || req.body.state || req.params.state,
      district: req.query.district || req.body.district || req.params.district,
      subDistrict: req.query.subDistrict || req.body.subDistrict || req.params.subDistrict
    };
    
    // Check if user can access the requested location
    const hasAccess = req.user.canAccessLocation(
      requestedLocation.district,
      requestedLocation.state,
      requestedLocation.subDistrict
    );
    
    if (!hasAccess) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied for requested location'
      });
    }
    
    next();
  } catch (error) {
    logger.error('Location access middleware error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Location access check failed'
    });
  }
};

/**
 * Check if user can access specific facility
 */
export const requireFacilityAccess = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }
    
    // Superadmin and admin have access to all facilities
    if (['superadmin', 'admin'].includes(req.user.role)) {
      return next();
    }
    
    const facilityId = req.params.facilityId || req.body.facilityId || req.query.facilityId;
    
    if (!facilityId) {
      return res.status(400).json({
        error: 'Bad request',
        message: 'Facility ID required'
      });
    }
    
    // For faculty role, check if they're assigned to this facility
    if (req.user.role === 'faculty') {
      if (!req.user.facilityId || req.user.facilityId.toString() !== facilityId.toString()) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Access denied for this facility'
        });
      }
    }
    
    // For other roles, facility access is controlled by location
    // This would be checked in the actual facility retrieval logic
    
    next();
  } catch (error) {
    logger.error('Facility access middleware error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Facility access check failed'
    });
  }
};

/**
 * Dynamic permission checker based on resource and action
 * @param {string} resource - Resource type (facility, user, report, etc.)
 * @param {string} action - Action type (create, read, update, delete)
 */
export const requireDynamicPermission = (resource, action) => {
  const permission = `${resource}.${action}`;
  return requirePermission(permission);
};

/**
 * Check ownership of resource (user can only modify their own data)
 */
export const requireOwnership = (ownerField = 'createdBy') => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Authentication required'
        });
      }
      
      // Superadmin and admin can modify any resource
      if (['superadmin', 'admin'].includes(req.user.role)) {
        return next();
      }
      
      // Check if resource belongs to user
      const resourceOwnerId = req.resource?.[ownerField] || req.body?.[ownerField];
      
      if (!resourceOwnerId) {
        return res.status(400).json({
          error: 'Bad request',
          message: 'Resource ownership cannot be determined'
        });
      }
      
      if (resourceOwnerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Access denied - you can only modify your own resources'
        });
      }
      
      next();
    } catch (error) {
      logger.error('Ownership middleware error:', error);
      res.status(500).json({
        error: 'Internal server error',
        message: 'Ownership check failed'
      });
    }
  };
};

/**
 * Role-based data filtering
 * Automatically filters data based on user's role and location
 */
export const applyRoleFilters = (req, res, next) => {
  try {
    if (!req.user) {
      return next();
    }
    
    // Initialize filters object
    req.filters = req.filters || {};
    
    // Apply role-based location filters
    if (!['superadmin', 'admin'].includes(req.user.role)) {
      if (req.user.state) {
        req.filters.state = req.user.state;
      }
      
      if (req.user.district && ['faculty', 'sub_district', 'district'].includes(req.user.role)) {
        req.filters.district = req.user.district;
      }
      
      if (req.user.subDistrict && ['faculty', 'sub_district'].includes(req.user.role)) {
        req.filters.subDistrict = req.user.subDistrict;
      }
      
      // For faculty, only show their facility's data
      if (req.user.role === 'faculty' && req.user.facilityId) {
        req.filters.facilityId = req.user.facilityId;
      }
    }
    
    next();
  } catch (error) {
    logger.error('Role filters middleware error:', error);
    next(); // Don't fail the request, just log the error
  }
};

/**
 * Check if user can perform bulk operations
 */
export const requireBulkOperationPermission = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }
    
    // Only district level and above can perform bulk operations
    const allowedRoles = ['district', 'state', 'admin', 'superadmin'];
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Bulk operations require district level access or higher'
      });
    }
    
    next();
  } catch (error) {
    logger.error('Bulk operation permission middleware error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Bulk operation permission check failed'
    });
  }
};

/**
 * Get user permissions (utility function)
 */
export const getUserPermissions = (userRole) => {
  const permissions = [];
  
  for (const [permission, roles] of Object.entries(PERMISSIONS)) {
    if (roles.includes(userRole)) {
      permissions.push(permission);
    }
  }
  
  return permissions;
};

/**
 * Check if user has specific permission (utility function)
 */
export const hasPermission = (userRole, permission) => {
  const allowedRoles = PERMISSIONS[permission];
  return allowedRoles && allowedRoles.includes(userRole);
};

export default {
  requirePermission,
  requireMinimumRole,
  requireLocationAccess,
  requireFacilityAccess,
  requireDynamicPermission,
  requireOwnership,
  applyRoleFilters,
  requireBulkOperationPermission,
  getUserPermissions,
  hasPermission,
  ROLE_HIERARCHY,
  PERMISSIONS
};