import express from 'express';
import { requirePermission, requireLocationAccess } from '../middleware/rbac.js';
import { userManagementRateLimiter } from '../middleware/rateLimiter.js';
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  activateUser,
  getUserStats
} from '../controllers/users.controller.js';

const router = express.Router();

// Apply rate limiting to all user management routes
router.use(userManagementRateLimiter);

// Get user statistics
router.get('/stats', requirePermission('user.read'), getUserStats);

// Get all users
router.get('/', requirePermission('user.read'), requireLocationAccess, getUsers);

// Get single user
router.get('/:id', getUserById);

// Create new user
router.post('/', requirePermission('user.create'), createUser);

// Update user
router.put('/:id', updateUser);

// Activate user
router.put('/:id/activate', requirePermission('user.activate'), activateUser);

// Delete user (soft delete)
router.delete('/:id', requirePermission('user.delete'), deleteUser);

export default router;