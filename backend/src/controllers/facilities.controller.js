import Facility from '../models/Facility.js';
import PerformanceEntry from '../models/PerformanceEntry.js';
import AuditLog from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { validateFacility, validateListQuery } from '../utils/validators.js';
import { logger } from '../utils/logger.js';

/**
 * @desc    Get all facilities
 * @route   GET /api/facilities
 * @access  Private
 */
export const getFacilities = asyncHandler(async (req, res) => {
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

  const { page, limit, sort, search, status, state, district, subDistrict, facilityType, category } = value;

  // Build query with role-based filtering
  let query = {};

  // Apply role-based location filtering
  if (!['superadmin', 'admin'].includes(req.user.role)) {
    if (req.user.state) query['address.state'] = req.user.state;
    if (req.user.district && ['faculty', 'sub_district', 'district'].includes(req.user.role)) {
      query['address.district'] = req.user.district;
    }
    if (req.user.subDistrict && ['faculty', 'sub_district'].includes(req.user.role)) {
      query['address.subDistrict'] = req.user.subDistrict;
    }
    // Faculty can only see their own facility
    if (req.user.role === 'faculty' && req.user.facilityId) {
      query._id = req.user.facilityId;
    }
  }

  // Apply query filters
  if (status !== 'all') {
    query.isActive = status === 'active';
  }

  // Apply additional filters from query params
  if (state) query['address.state'] = state;
  if (district) query['address.district'] = district;
  if (subDistrict) query['address.subDistrict'] = subDistrict;
  if (facilityType) query.type = facilityType;
  if (category) query.category = category;

  // Apply search
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { 'address.city': { $regex: search, $options: 'i' } },
      { 'address.district': { $regex: search, $options: 'i' } }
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
  const [facilities, totalFacilities] = await Promise.all([
    Facility.find(query)
      .populate('createdBy', 'name email')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Facility.countDocuments(query)
  ]);

  // Calculate pagination info
  const totalPages = Math.ceil(totalFacilities / limit);

  res.json({
    success: true,
    data: {
      facilities,
      pagination: {
        currentPage: page,
        totalPages,
        totalFacilities,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
});

/**
 * @desc    Get single facility by ID
 * @route   GET /api/facilities/:id
 * @access  Private
 */
export const getFacilityById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const facility = await Facility.findById(id)
    .populate('createdBy', 'name email role');

  if (!facility) {
    throw new AppError('Facility not found', 404, 'FACILITY_NOT_FOUND');
  }

  // Check if user can access this facility
  if (req.user.role === 'faculty' && req.user.facilityId?.toString() !== id) {
    throw new AppError('Access denied for this facility', 403, 'FACILITY_ACCESS_DENIED');
  }

  // Check location-based access
  if (!['superadmin', 'admin'].includes(req.user.role)) {
    const hasAccess = req.user.canAccessLocation(
      facility.address.district,
      facility.address.state,
      facility.address.subDistrict
    );

    if (!hasAccess) {
      throw new AppError('Access denied for this facility location', 403, 'LOCATION_ACCESS_DENIED');
    }
  }

  res.json({
    success: true,
    data: {
      facility
    }
  });
});

/**
 * @desc    Create new facility
 * @route   POST /api/facilities
 * @access  Private (faculty, admin, superadmin)
 */
export const createFacility = asyncHandler(async (req, res) => {
  // Validate input data
  const { error, value } = validateFacility(req.body);
  if (error) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', {
      errors: error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }))
    });
  }

  // Check if facility code already exists
  const existingFacility = await Facility.findOne({ code: value.code });
  if (existingFacility) {
    throw new AppError('Facility code already exists', 400, 'DUPLICATE_FACILITY_CODE');
  }

  // Create facility
  const facility = new Facility({
    ...value,
    createdBy: req.user._id
  });

  await facility.save();

  // Log the creation
  await AuditLog.logAction({
    action: 'CREATE',
    resource: {
      type: 'Facility',
      id: facility._id,
      name: facility.name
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
      location: {
        district: facility.address.district,
        state: facility.address.state,
        subDistrict: facility.address.subDistrict
      },
      notes: 'New facility created',
      severity: 'MEDIUM'
    }
  });

  // Populate the created facility
  await facility.populate('createdBy', 'name email');

  res.status(201).json({
    success: true,
    message: 'Facility created successfully',
    data: {
      facility
    }
  });
});

/**
 * @desc    Update facility
 * @route   PUT /api/facilities/:id
 * @access  Private (faculty for own facility, admin/superadmin for all)
 */
export const updateFacility = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get current facility for access check and audit log
  const currentFacility = await Facility.findById(id);
  if (!currentFacility) {
    throw new AppError('Facility not found', 404, 'FACILITY_NOT_FOUND');
  }

  // Check permissions
  if (req.user.role === 'faculty') {
    if (req.user.facilityId?.toString() !== id) {
      throw new AppError('Access denied - you can only update your own facility', 403, 'FACILITY_UPDATE_DENIED');
    }
  } else if (!['admin', 'superadmin'].includes(req.user.role)) {
    // Check location-based access for other roles
    const hasAccess = req.user.canAccessLocation(
      currentFacility.address.district,
      currentFacility.address.state,
      currentFacility.address.subDistrict
    );

    if (!hasAccess) {
      throw new AppError('Access denied for this facility location', 403, 'LOCATION_ACCESS_DENIED');
    }
  }

  // Validate input data
  const { error, value } = validateFacility(req.body);
  if (error) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', {
      errors: error.details.map(detail => ({
        field: detail.path[0],
        message: detail.message
      }))
    });
  }

  // Check if new facility code conflicts with existing ones (if code is being changed)
  if (value.code && value.code !== currentFacility.code) {
    const existingFacility = await Facility.findOne({ code: value.code });
    if (existingFacility) {
      throw new AppError('Facility code already exists', 400, 'DUPLICATE_FACILITY_CODE');
    }
  }

  // Update facility
  const updatedFacility = await Facility.findByIdAndUpdate(
    id,
    value,
    { 
      new: true, 
      runValidators: true 
    }
  ).populate('createdBy', 'name email');

  // Log the update
  await AuditLog.logAction({
    action: 'UPDATE',
    resource: {
      type: 'Facility',
      id: updatedFacility._id,
      name: updatedFacility.name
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
      before: currentFacility.toObject(),
      after: value,
      fields: Object.keys(value)
    },
    metadata: {
      facility: {
        id: updatedFacility._id,
        name: updatedFacility.name,
        code: updatedFacility.code
      },
      location: {
        district: updatedFacility.address.district,
        state: updatedFacility.address.state,
        subDistrict: updatedFacility.address.subDistrict
      },
      notes: 'Facility updated',
      severity: 'MEDIUM'
    }
  });

  res.json({
    success: true,
    message: 'Facility updated successfully',
    data: {
      facility: updatedFacility
    }
  });
});

/**
 * @desc    Delete facility
 * @route   DELETE /api/facilities/:id
 * @access  Private (admin/superadmin only)
 */
export const deleteFacility = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const facility = await Facility.findById(id);
  if (!facility) {
    throw new AppError('Facility not found', 404, 'FACILITY_NOT_FOUND');
  }

  // Check if facility has associated performance entries
  const entryCount = await PerformanceEntry.countDocuments({ facilityId: id });
  if (entryCount > 0) {
    throw new AppError(
      'Cannot delete facility with existing performance entries', 
      400, 
      'FACILITY_HAS_ENTRIES'
    );
  }

  // Soft delete by deactivating
  facility.isActive = false;
  await facility.save();

  // Log the deletion
  await AuditLog.logAction({
    action: 'DELETE',
    resource: {
      type: 'Facility',
      id: facility._id,
      name: facility.name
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
      facility: {
        id: facility._id,
        name: facility.name,
        code: facility.code
      },
      notes: 'Facility deactivated',
      severity: 'HIGH'
    }
  });

  res.json({
    success: true,
    message: 'Facility deactivated successfully'
  });
});

/**
 * @desc    Get facility statistics
 * @route   GET /api/facilities/stats
 * @access  Private
 */
export const getFacilityStats = asyncHandler(async (req, res) => {
  // Build location filter based on user role
  let locationFilter = {};
  if (!['superadmin', 'admin'].includes(req.user.role)) {
    if (req.user.state) locationFilter['address.state'] = req.user.state;
    if (req.user.district) locationFilter['address.district'] = req.user.district;
    if (req.user.subDistrict) locationFilter['address.subDistrict'] = req.user.subDistrict;
  }

  const [overviewStats, typeStats, categoryStats, locationStats] = await Promise.all([
    // Overall statistics
    Facility.aggregate([
      { $match: { ...locationFilter, isActive: true } },
      {
        $group: {
          _id: null,
          totalFacilities: { $sum: 1 },
          totalBeds: { $sum: '$capacity.totalBeds' },
          totalDoctors: { $sum: '$staff.doctors' },
          totalNurses: { $sum: '$staff.nurses' },
          avgBeds: { $avg: '$capacity.totalBeds' }
        }
      }
    ]),

    // Statistics by facility type
    Facility.aggregate([
      { $match: { ...locationFilter, isActive: true } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalBeds: { $sum: '$capacity.totalBeds' },
          avgBeds: { $avg: '$capacity.totalBeds' }
        }
      }
    ]),

    // Statistics by category
    Facility.aggregate([
      { $match: { ...locationFilter, isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalBeds: { $sum: '$capacity.totalBeds' }
        }
      }
    ]),

    // Statistics by location (district)
    Facility.aggregate([
      { $match: { ...locationFilter, isActive: true } },
      {
        $group: {
          _id: { district: '$address.district', state: '$address.state' },
          count: { $sum: 1 },
          totalBeds: { $sum: '$capacity.totalBeds' }
        }
      }
    ])
  ]);

  res.json({
    success: true,
    data: {
      overview: overviewStats[0] || { 
        totalFacilities: 0, 
        totalBeds: 0, 
        totalDoctors: 0, 
        totalNurses: 0,
        avgBeds: 0 
      },
      byType: typeStats,
      byCategory: categoryStats,
      byLocation: locationStats
    }
  });
});

/**
 * @desc    Get facilities with performance summary
 * @route   GET /api/facilities/performance-summary
 * @access  Private
 */
export const getFacilitiesWithPerformance = asyncHandler(async (req, res) => {
  const { year = new Date().getFullYear(), month } = req.query;

  // Build location filter based on user role
  let locationFilter = {};
  if (!['superadmin', 'admin'].includes(req.user.role)) {
    if (req.user.state) locationFilter['address.state'] = req.user.state;
    if (req.user.district) locationFilter['address.district'] = req.user.district;
    if (req.user.subDistrict) locationFilter['address.subDistrict'] = req.user.subDistrict;
  }

  // Build performance match criteria
  let performanceMatch = { 'reportingPeriod.year': parseInt(year) };
  if (month) {
    performanceMatch['reportingPeriod.month'] = parseInt(month);
  }

  const facilities = await Facility.aggregate([
    { $match: { ...locationFilter, isActive: true } },
    {
      $lookup: {
        from: 'performanceentries',
        let: { facilityId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ['$facilityId', '$$facilityId'] },
              ...performanceMatch,
              status: 'approved'
            }
          },
          {
            $project: {
              'opd.totalPatients': 1,
              'ipd.totalAdmissions': 1,
              'ipd.bedOccupancyRate': 1,
              'immunization.totalVaccinations': 1,
              'reportingPeriod': 1,
              totalPatients: { $add: ['$opd.totalPatients', '$ipd.totalAdmissions'] }
            }
          }
        ],
        as: 'performanceEntries'
      }
    },
    {
      $addFields: {
        latestPerformance: { $arrayElemAt: ['$performanceEntries', -1] },
        performanceEntryCount: { $size: '$performanceEntries' }
      }
    },
    {
      $project: {
        name: 1,
        code: 1,
        type: 1,
        category: 1,
        address: 1,
        capacity: 1,
        staff: 1,
        latestPerformance: 1,
        performanceEntryCount: 1,
        hasCurrentData: { $gt: ['$performanceEntryCount', 0] }
      }
    },
    { $sort: { name: 1 } }
  ]);

  res.json({
    success: true,
    data: {
      facilities,
      period: { year: parseInt(year), month: month ? parseInt(month) : null }
    }
  });
});

export default {
  getFacilities,
  getFacilityById,
  createFacility,
  updateFacility,
  deleteFacility,
  getFacilityStats,
  getFacilitiesWithPerformance
};