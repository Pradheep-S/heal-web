import express from 'express';
import { requirePermission, requireLocationAccess, requireFacilityAccess } from '../middleware/rbac.js';
import {
  getFacilities,
  getFacilityById,
  createFacility,
  updateFacility,
  deleteFacility,
  getFacilityStats,
  getFacilitiesWithPerformance
} from '../controllers/facilities.controller.js';

const router = express.Router();

// Get facility statistics
router.get('/stats', requirePermission('facility.read'), getFacilityStats);

// Get facilities with performance summary
router.get('/performance-summary', requirePermission('facility.read'), getFacilitiesWithPerformance);

// Get all facilities
router.get('/', requirePermission('facility.read'), requireLocationAccess, getFacilities);

// Get single facility
router.get('/:id', requirePermission('facility.read'), getFacilityById);

// Create new facility
router.post('/', requirePermission('facility.create'), createFacility);

// Update facility
router.put('/:id', requirePermission('facility.update'), requireFacilityAccess, updateFacility);

// Delete facility
router.delete('/:id', requirePermission('facility.delete'), deleteFacility);

export default router;