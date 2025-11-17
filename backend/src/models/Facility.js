import mongoose from 'mongoose';

const facilitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Facility name is required'],
    trim: true,
    maxlength: [200, 'Facility name cannot exceed 200 characters']
  },
  code: {
    type: String,
    required: [true, 'Facility code is required'],
    unique: true,
    trim: true,
    uppercase: true,
    match: [/^[A-Z0-9]{6,20}$/, 'Facility code must be 6-20 uppercase alphanumeric characters']
  },
  type: {
    type: String,
    required: [true, 'Facility type is required'],
    enum: [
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
    ]
  },
  category: {
    type: String,
    required: true,
    enum: ['Government', 'Private', 'NGO', 'Trust']
  },
  address: {
    street: String,
    city: String,
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    pincode: {
      type: String,
      match: [/^\d{6}$/, 'Pincode must be 6 digits']
    },
    subDistrict: {
      type: String,
      trim: true
    }
  },
  contact: {
    phone: {
      type: String,
      match: [/^\+?[\d\s-()]{10,15}$/, 'Please enter a valid phone number']
    },
    email: {
      type: String,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    website: String
  },
  capacity: {
    totalBeds: {
      type: Number,
      min: [0, 'Total beds cannot be negative'],
      default: 0
    },
    opdCapacity: {
      type: Number,
      min: [0, 'OPD capacity cannot be negative'],
      default: 0
    },
    ipdCapacity: {
      type: Number,
      min: [0, 'IPD capacity cannot be negative'],
      default: 0
    },
    emergencyBeds: {
      type: Number,
      min: [0, 'Emergency beds cannot be negative'],
      default: 0
    },
    icuBeds: {
      type: Number,
      min: [0, 'ICU beds cannot be negative'],
      default: 0
    }
  },
  services: {
    maternity: { type: Boolean, default: false },
    pediatrics: { type: Boolean, default: false },
    emergency: { type: Boolean, default: false },
    surgery: { type: Boolean, default: false },
    laboratory: { type: Boolean, default: false },
    radiology: { type: Boolean, default: false },
    pharmacy: { type: Boolean, default: false },
    bloodBank: { type: Boolean, default: false },
    ambulance: { type: Boolean, default: false },
    telemedicine: { type: Boolean, default: false }
  },
  staff: {
    doctors: {
      type: Number,
      min: [0, 'Number of doctors cannot be negative'],
      default: 0
    },
    nurses: {
      type: Number,
      min: [0, 'Number of nurses cannot be negative'],
      default: 0
    },
    paramedics: {
      type: Number,
      min: [0, 'Number of paramedics cannot be negative'],
      default: 0
    },
    support: {
      type: Number,
      min: [0, 'Number of support staff cannot be negative'],
      default: 0
    }
  },
  schemes: {
    ayushman: { type: Boolean, default: false },
    jssk: { type: Boolean, default: false },
    rbsk: { type: Boolean, default: false },
    ncd: { type: Boolean, default: false },
    pmjay: { type: Boolean, default: false },
    immunization: { type: Boolean, default: false }
  },
  geoLocation: {
    latitude: {
      type: Number,
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90']
    },
    longitude: {
      type: Number,
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180']
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  registrationDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  metadata: {
    establishmentYear: {
      type: Number,
      min: [1800, 'Establishment year seems too old'],
      max: [new Date().getFullYear(), 'Establishment year cannot be in the future']
    },
    accreditation: String,
    nhm: { type: Boolean, default: false },
    tags: [String],
    notes: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
facilitySchema.index({ code: 1 });
facilitySchema.index({ 'address.district': 1, 'address.state': 1 });
facilitySchema.index({ type: 1, category: 1 });
facilitySchema.index({ isActive: 1 });
facilitySchema.index({ 'address.state': 1, 'address.district': 1, 'address.subDistrict': 1 });

// Compound index for geospatial queries
facilitySchema.index({ 'geoLocation.latitude': 1, 'geoLocation.longitude': 1 });

// Text search index
facilitySchema.index({
  name: 'text',
  code: 'text',
  'address.city': 'text',
  'metadata.tags': 'text'
});

// Virtual for full address
facilitySchema.virtual('fullAddress').get(function() {
  const address = this.address;
  return [
    address.street,
    address.city,
    address.district,
    address.state,
    address.pincode
  ].filter(Boolean).join(', ');
});

// Virtual for performance entries
facilitySchema.virtual('performanceEntries', {
  ref: 'PerformanceEntry',
  localField: '_id',
  foreignField: 'facilityId'
});

// Pre-save middleware
facilitySchema.pre('save', function(next) {
  this.lastUpdated = new Date();
  next();
});

// Static methods
facilitySchema.statics.findByLocation = function(location = {}) {
  const query = { isActive: true };
  
  if (location.state) query['address.state'] = location.state;
  if (location.district) query['address.district'] = location.district;
  if (location.subDistrict) query['address.subDistrict'] = location.subDistrict;
  
  return this.find(query);
};

facilitySchema.statics.findByType = function(type) {
  return this.find({ type, isActive: true });
};

facilitySchema.statics.findWithCapacity = function(minBeds = 0) {
  return this.find({ 
    'capacity.totalBeds': { $gte: minBeds },
    isActive: true 
  });
};

// Instance methods
facilitySchema.methods.hasService = function(serviceName) {
  return this.services[serviceName] === true;
};

facilitySchema.methods.getOccupancyRate = async function(date = new Date()) {
  // This would typically calculate based on current admissions
  // For now, return a placeholder
  return Math.random() * 100;
};

// Aggregate helpers
facilitySchema.statics.getStatistics = function(filters = {}) {
  const matchStage = { isActive: true, ...filters };
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalFacilities: { $sum: 1 },
        totalBeds: { $sum: '$capacity.totalBeds' },
        totalDoctors: { $sum: '$staff.doctors' },
        totalNurses: { $sum: '$staff.nurses' },
        facilitiesByType: {
          $push: {
            type: '$type',
            count: 1
          }
        }
      }
    }
  ]);
};

const Facility = mongoose.model('Facility', facilitySchema);

export default Facility;