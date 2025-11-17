import Joi from 'joi';

// User role validation
const roleSchema = Joi.string().valid('faculty', 'sub_district', 'district', 'state', 'admin', 'superadmin');

// MongoDB ObjectId validation
const objectIdSchema = Joi.string().pattern(/^[0-9a-fA-F]{24}$/).message('Invalid ObjectId format');

/**
 * User signup validation
 */
export const validateSignup = (data) => {
  const schema = Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.min': 'Name must be at least 2 characters long',
        'string.max': 'Name cannot exceed 100 characters',
        'any.required': 'Name is required'
      }),
    
    email: Joi.string()
      .email()
      .lowercase()
      .required()
      .messages({
        'string.email': 'Please enter a valid email address',
        'any.required': 'Email is required'
      }),
    
    password: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters long',
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
        'any.required': 'Password is required'
      }),
    
    confirmPassword: Joi.string()
      .valid(Joi.ref('password'))
      .required()
      .messages({
        'any.only': 'Passwords do not match',
        'any.required': 'Password confirmation is required'
      }),
    
    role: roleSchema.default('faculty'),
    
    facilityId: objectIdSchema.when('role', {
      is: 'faculty',
      then: Joi.required(),
      otherwise: Joi.optional()
    }),
    
    district: Joi.string()
      .trim()
      .when('role', {
        is: Joi.string().valid('faculty', 'sub_district', 'district'),
        then: Joi.required(),
        otherwise: Joi.optional()
      }),
    
    state: Joi.string()
      .trim()
      .when('role', {
        is: Joi.string().valid('faculty', 'sub_district', 'district', 'state'),
        then: Joi.required(),
        otherwise: Joi.optional()
      }),
    
    subDistrict: Joi.string()
      .trim()
      .when('role', {
        is: Joi.string().valid('faculty', 'sub_district'),
        then: Joi.required(),
        otherwise: Joi.optional()
      }),
    
    profile: Joi.object({
      phone: Joi.string().pattern(/^\+?[\d\s-()]{10,15}$/).optional(),
      department: Joi.string().max(100).optional(),
      designation: Joi.string().max(100).optional()
    }).optional()
  }).with('password', 'confirmPassword');

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * User login validation
 */
export const validateLogin = (data) => {
  const schema = Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please enter a valid email address',
        'any.required': 'Email is required'
      }),
    
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password is required'
      })
  });

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * Password reset validation
 */
export const validatePasswordReset = (data) => {
  const schema = Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please enter a valid email address',
        'any.required': 'Email is required'
      })
  });

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * User update validation
 */
export const validateUserUpdate = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(2).max(100).optional(),
    email: Joi.string().email().lowercase().optional(),
    role: roleSchema.optional(),
    isActive: Joi.boolean().optional(),
    facilityId: objectIdSchema.optional(),
    district: Joi.string().trim().optional(),
    state: Joi.string().trim().optional(),
    subDistrict: Joi.string().trim().optional(),
    profile: Joi.object({
      phone: Joi.string().pattern(/^\+?[\d\s-()]{10,15}$/).optional(),
      department: Joi.string().max(100).optional(),
      designation: Joi.string().max(100).optional()
    }).optional()
  });

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * Facility validation
 */
export const validateFacility = (data) => {
  const schema = Joi.object({
    name: Joi.string()
      .trim()
      .max(200)
      .required()
      .messages({
        'string.max': 'Facility name cannot exceed 200 characters',
        'any.required': 'Facility name is required'
      }),
    
    code: Joi.string()
      .trim()
      .uppercase()
      .pattern(/^[A-Z0-9]{6,20}$/)
      .required()
      .messages({
        'string.pattern.base': 'Facility code must be 6-20 uppercase alphanumeric characters',
        'any.required': 'Facility code is required'
      }),
    
    type: Joi.string()
      .valid(
        'Primary Health Centre',
        'Community Health Centre',
        'Sub District Hospital',
        'District Hospital',
        'Medical College Hospital',
        'Specialty Hospital',
        'Private Hospital',
        'Nursing Home',
        'Dispensary',
        'Clinic'
      )
      .required(),
    
    category: Joi.string()
      .valid('Government', 'Private', 'NGO', 'Trust')
      .required(),
    
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      district: Joi.string().required(),
      state: Joi.string().required(),
      pincode: Joi.string().pattern(/^\d{6}$/).optional(),
      subDistrict: Joi.string().optional()
    }).required(),
    
    contact: Joi.object({
      phone: Joi.string().pattern(/^\+?[\d\s-()]{10,15}$/).optional(),
      email: Joi.string().email().optional(),
      website: Joi.string().uri().optional()
    }).optional(),
    
    capacity: Joi.object({
      totalBeds: Joi.number().min(0).default(0),
      opdCapacity: Joi.number().min(0).default(0),
      ipdCapacity: Joi.number().min(0).default(0),
      emergencyBeds: Joi.number().min(0).default(0),
      icuBeds: Joi.number().min(0).default(0)
    }).optional(),
    
    staff: Joi.object({
      doctors: Joi.number().min(0).default(0),
      nurses: Joi.number().min(0).default(0),
      paramedics: Joi.number().min(0).default(0),
      support: Joi.number().min(0).default(0)
    }).optional(),
    
    geoLocation: Joi.object({
      latitude: Joi.number().min(-90).max(90).optional(),
      longitude: Joi.number().min(-180).max(180).optional()
    }).optional(),
    
    metadata: Joi.object({
      establishmentYear: Joi.number().min(1800).max(new Date().getFullYear()).optional(),
      accreditation: Joi.string().optional(),
      nhm: Joi.boolean().default(false),
      tags: Joi.array().items(Joi.string()).optional(),
      notes: Joi.string().optional()
    }).optional()
  });

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * Performance entry validation
 */
export const validatePerformanceEntry = (data) => {
  const currentYear = new Date().getFullYear();
  
  const schema = Joi.object({
    facilityId: objectIdSchema.required(),
    
    reportingPeriod: Joi.object({
      month: Joi.number().integer().min(1).max(12).required(),
      year: Joi.number().integer().min(2020).max(currentYear + 1).required()
    }).required(),
    
    opd: Joi.object({
      totalPatients: Joi.number().min(0).required(),
      newPatients: Joi.number().min(0).required(),
      revisitPatients: Joi.number().min(0).required(),
      pediatricPatients: Joi.number().min(0).default(0),
      geriatricPatients: Joi.number().min(0).default(0),
      emergencyPatients: Joi.number().min(0).default(0)
    }).required(),
    
    ipd: Joi.object({
      totalAdmissions: Joi.number().min(0).required(),
      totalDischarges: Joi.number().min(0).required(),
      averageLengthOfStay: Joi.number().min(0).default(0),
      bedOccupancyRate: Joi.number().min(0).max(100).default(0),
      maternityDeliveries: Joi.number().min(0).default(0),
      surgeries: Joi.number().min(0).default(0)
    }).required(),
    
    immunization: Joi.object({
      bcg: Joi.number().min(0).default(0),
      opv: Joi.number().min(0).default(0),
      dpt: Joi.number().min(0).default(0),
      measles: Joi.number().min(0).default(0),
      hepatitisB: Joi.number().min(0).default(0),
      tetanus: Joi.number().min(0).default(0),
      totalVaccinations: Joi.number().min(0).default(0)
    }).optional(),
    
    maternalHealth: Joi.object({
      ancRegistrations: Joi.number().min(0).default(0),
      ancCheckups: Joi.number().min(0).default(0),
      institutionalDeliveries: Joi.number().min(0).default(0),
      homeDeliveries: Joi.number().min(0).default(0),
      pncCheckups: Joi.number().min(0).default(0),
      maternalDeaths: Joi.number().min(0).default(0)
    }).optional(),
    
    childHealth: Joi.object({
      infantDeaths: Joi.number().min(0).default(0),
      neonatalDeaths: Joi.number().min(0).default(0),
      underFiveDeaths: Joi.number().min(0).default(0),
      malnourishedChildren: Joi.number().min(0).default(0),
      growthMonitoring: Joi.number().min(0).default(0)
    }).optional(),
    
    notes: Joi.string().max(500).optional()
  });

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * Query parameter validation for lists
 */
export const validateListQuery = (data) => {
  const schema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sort: Joi.string().optional(),
    search: Joi.string().max(100).optional(),
    status: Joi.string().valid('active', 'inactive', 'all').default('active'),
    role: roleSchema.optional(),
    state: Joi.string().optional(),
    district: Joi.string().optional(),
    subDistrict: Joi.string().optional(),
    facilityType: Joi.string().optional(),
    category: Joi.string().optional()
  });

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * File upload validation
 */
export const validateFileUpload = (data) => {
  const schema = Joi.object({
    title: Joi.string().trim().max(200).required(),
    category: Joi.string()
      .valid('policy', 'guideline', 'report', 'manual', 'research', 'regulation', 'procedure', 'other')
      .default('other'),
    tags: Joi.array().items(Joi.string()).optional(),
    department: Joi.string().max(100).optional(),
    visibility: Joi.string().valid('public', 'restricted', 'private').default('restricted'),
    allowedRoles: Joi.array().items(roleSchema).optional(),
    location: Joi.object({
      state: Joi.string().optional(),
      district: Joi.string().optional(),
      subDistrict: Joi.string().optional()
    }).optional()
  });

  return schema.validate(data, { abortEarly: false, stripUnknown: true });
};

/**
 * Validation middleware
 */
export const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message,
            value: detail.context?.value
          }))
        }
      });
    }
    
    req.body = value;
    next();
  };
};

export default {
  validateSignup,
  validateLogin,
  validatePasswordReset,
  validateUserUpdate,
  validateFacility,
  validatePerformanceEntry,
  validateListQuery,
  validateFileUpload,
  validate
};