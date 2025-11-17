import express from 'express';
import { requirePermission, requireLocationAccess } from '../middleware/rbac.js';
import { exportRateLimiter } from '../middleware/rateLimiter.js';
import {
  getReports,
  exportReport
} from '../controllers/reports.controller.js';

const router = express.Router();

// Get reports
router.get('/', requirePermission('report.read'), requireLocationAccess, getReports);

// Export reports (with rate limiting)
router.get('/export', exportRateLimiter, requirePermission('report.export'), requireLocationAccess, exportReport);

export default router;