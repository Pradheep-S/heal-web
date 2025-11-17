import mongoose from 'mongoose';

const performanceEntrySchema = new mongoose.Schema({
  facilityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Facility',
    required: [true, 'Facility ID is required']
  },
  reportingPeriod: {
    month: {
      type: Number,
      required: [true, 'Reporting month is required'],
      min: [1, 'Month must be between 1 and 12'],
      max: [12, 'Month must be between 1 and 12']
    },
    year: {
      type: Number,
      required: [true, 'Reporting year is required'],
      min: [2020, 'Year must be 2020 or later'],
      max: [new Date().getFullYear() + 1, 'Year cannot be more than next year']
    },
    quarter: {
      type: Number,
      min: [1, 'Quarter must be between 1 and 4'],
      max: [4, 'Quarter must be between 1 and 4']
    }
  },
  
  // OPD (Outpatient Department) Data
  opd: {
    totalPatients: {
      type: Number,
      required: true,
      min: [0, 'Total patients cannot be negative']
    },
    newPatients: {
      type: Number,
      required: true,
      min: [0, 'New patients cannot be negative']
    },
    revisitPatients: {
      type: Number,
      required: true,
      min: [0, 'Revisit patients cannot be negative']
    },
    pediatricPatients: {
      type: Number,
      min: [0, 'Pediatric patients cannot be negative'],
      default: 0
    },
    geriatricPatients: {
      type: Number,
      min: [0, 'Geriatric patients cannot be negative'],
      default: 0
    },
    emergencyPatients: {
      type: Number,
      min: [0, 'Emergency patients cannot be negative'],
      default: 0
    }
  },

  // IPD (Inpatient Department) Data
  ipd: {
    totalAdmissions: {
      type: Number,
      required: true,
      min: [0, 'Total admissions cannot be negative']
    },
    totalDischarges: {
      type: Number,
      required: true,
      min: [0, 'Total discharges cannot be negative']
    },
    averageLengthOfStay: {
      type: Number,
      min: [0, 'Average length of stay cannot be negative'],
      default: 0
    },
    bedOccupancyRate: {
      type: Number,
      min: [0, 'Bed occupancy rate cannot be negative'],
      max: [100, 'Bed occupancy rate cannot exceed 100%'],
      default: 0
    },
    maternityDeliveries: {
      type: Number,
      min: [0, 'Maternity deliveries cannot be negative'],
      default: 0
    },
    surgeries: {
      type: Number,
      min: [0, 'Surgeries cannot be negative'],
      default: 0
    }
  },

  // Immunization Data
  immunization: {
    bcg: { type: Number, min: 0, default: 0 },
    opv: { type: Number, min: 0, default: 0 },
    dpt: { type: Number, min: 0, default: 0 },
    measles: { type: Number, min: 0, default: 0 },
    hepatitisB: { type: Number, min: 0, default: 0 },
    tetanus: { type: Number, min: 0, default: 0 },
    totalVaccinations: { type: Number, min: 0, default: 0 }
  },

  // Maternal Health
  maternalHealth: {
    ancRegistrations: { type: Number, min: 0, default: 0 },
    ancCheckups: { type: Number, min: 0, default: 0 },
    institutionalDeliveries: { type: Number, min: 0, default: 0 },
    homeDeliveries: { type: Number, min: 0, default: 0 },
    pncCheckups: { type: Number, min: 0, default: 0 },
    maternalDeaths: { type: Number, min: 0, default: 0 }
  },

  // Child Health
  childHealth: {
    infantDeaths: { type: Number, min: 0, default: 0 },
    neonatalDeaths: { type: Number, min: 0, default: 0 },
    underFiveDeaths: { type: Number, min: 0, default: 0 },
    malnourishedChildren: { type: Number, min: 0, default: 0 },
    growthMonitoring: { type: Number, min: 0, default: 0 }
  },

  // Family Planning
  familyPlanning: {
    newAcceptors: { type: Number, min: 0, default: 0 },
    sterilizations: { type: Number, min: 0, default: 0 },
    iudInsertions: { type: Number, min: 0, default: 0 },
    condomDistribution: { type: Number, min: 0, default: 0 },
    oralPillDistribution: { type: Number, min: 0, default: 0 }
  },

  // Disease Surveillance
  diseases: {
    malaria: { type: Number, min: 0, default: 0 },
    dengue: { type: Number, min: 0, default: 0 },
    typhoid: { type: Number, min: 0, default: 0 },
    tuberculosis: { type: Number, min: 0, default: 0 },
    hepatitis: { type: Number, min: 0, default: 0 },
    diarrhea: { type: Number, min: 0, default: 0 },
    pneumonia: { type: Number, min: 0, default: 0 },
    covid19: { type: Number, min: 0, default: 0 }
  },

  // NCD (Non-Communicable Diseases)
  ncd: {
    diabetes: { type: Number, min: 0, default: 0 },
    hypertension: { type: Number, min: 0, default: 0 },
    heartDisease: { type: Number, min: 0, default: 0 },
    stroke: { type: Number, min: 0, default: 0 },
    cancer: { type: Number, min: 0, default: 0 },
    mentalHealth: { type: Number, min: 0, default: 0 }
  },

  // Scheme-specific data
  schemes: {
    ayushman: {
      beneficiariesServed: { type: Number, min: 0, default: 0 },
      claimsProcessed: { type: Number, min: 0, default: 0 },
      amountClaimed: { type: Number, min: 0, default: 0 }
    },
    jssk: {
      beneficiariesServed: { type: Number, min: 0, default: 0 },
      freeDeliveries: { type: Number, min: 0, default: 0 },
      transportSupport: { type: Number, min: 0, default: 0 }
    },
    rbsk: {
      childrenScreened: { type: Number, min: 0, default: 0 },
      defectsIdentified: { type: Number, min: 0, default: 0 },
      treatmentProvided: { type: Number, min: 0, default: 0 }
    }
  },

  // Quality Indicators
  quality: {
    infectionRate: { type: Number, min: 0, max: 100, default: 0 },
    patientSatisfactionScore: { type: Number, min: 0, max: 100, default: 0 },
    mortalityRate: { type: Number, min: 0, max: 100, default: 0 },
    readmissionRate: { type: Number, min: 0, max: 100, default: 0 }
  },

  // Financial Data
  financial: {
    revenue: { type: Number, min: 0, default: 0 },
    expenditure: { type: Number, min: 0, default: 0 },
    govtAllocated: { type: Number, min: 0, default: 0 },
    govtUtilized: { type: Number, min: 0, default: 0 }
  },

  // Entry Management
  status: {
    type: String,
    enum: ['draft', 'submitted', 'approved', 'rejected'],
    default: 'draft'
  },
  submittedAt: Date,
  approvedAt: Date,
  rejectedAt: Date,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectionReason: String,
  
  // Metadata
  dataSource: {
    type: String,
    enum: ['manual', 'csv_import', 'api', 'mobile_app'],
    default: 'manual'
  },
  enteredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: String,
  attachments: [{
    filename: String,
    originalName: String,
    size: Number,
    uploadedAt: { type: Date, default: Date.now }
  }],
  validationErrors: [{
    field: String,
    message: String,
    severity: { type: String, enum: ['warning', 'error'], default: 'warning' }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for efficient querying
performanceEntrySchema.index({ facilityId: 1, 'reportingPeriod.year': -1, 'reportingPeriod.month': -1 });
performanceEntrySchema.index({ 'reportingPeriod.year': 1, 'reportingPeriod.month': 1 });
performanceEntrySchema.index({ status: 1, createdAt: -1 });
performanceEntrySchema.index({ enteredBy: 1, createdAt: -1 });

// Unique constraint to prevent duplicate entries
performanceEntrySchema.index(
  { facilityId: 1, 'reportingPeriod.year': 1, 'reportingPeriod.month': 1 },
  { unique: true }
);

// Virtual for reporting period string
performanceEntrySchema.virtual('reportingPeriodString').get(function() {
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  return `${months[this.reportingPeriod.month - 1]} ${this.reportingPeriod.year}`;
});

// Virtual for total patients across OPD and IPD
performanceEntrySchema.virtual('totalPatients').get(function() {
  return (this.opd.totalPatients || 0) + (this.ipd.totalAdmissions || 0);
});

// Virtual for performance score (calculated metric)
performanceEntrySchema.virtual('performanceScore').get(function() {
  // Simple scoring algorithm - can be enhanced
  let score = 0;
  const factors = [
    this.opd.totalPatients / 1000 * 20, // OPD utilization
    this.ipd.bedOccupancyRate, // Bed occupancy
    this.immunization.totalVaccinations / 100 * 15, // Immunization coverage
    100 - this.quality.infectionRate, // Quality (inverse of infection rate)
    this.quality.patientSatisfactionScore * 0.3 // Patient satisfaction
  ];
  
  score = factors.reduce((acc, factor) => acc + (factor || 0), 0);
  return Math.min(Math.max(score, 0), 100); // Cap between 0-100
});

// Pre-save middleware for validation and calculation
performanceEntrySchema.pre('save', function(next) {
  // Calculate quarter from month
  this.reportingPeriod.quarter = Math.ceil(this.reportingPeriod.month / 3);
  
  // Validate OPD data consistency
  if (this.opd.totalPatients < (this.opd.newPatients + this.opd.revisitPatients)) {
    this.validationErrors.push({
      field: 'opd.totalPatients',
      message: 'Total patients should equal new + revisit patients',
      severity: 'warning'
    });
  }
  
  // Auto-calculate total vaccinations if not provided
  if (!this.immunization.totalVaccinations) {
    this.immunization.totalVaccinations = 
      this.immunization.bcg + this.immunization.opv + 
      this.immunization.dpt + this.immunization.measles + 
      this.immunization.hepatitisB + this.immunization.tetanus;
  }
  
  next();
});

// Static methods for aggregations
performanceEntrySchema.statics.getMonthlyStats = function(year, month, filters = {}) {
  const matchStage = {
    'reportingPeriod.year': year,
    'reportingPeriod.month': month,
    status: 'approved',
    ...filters
  };
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalOPD: { $sum: '$opd.totalPatients' },
        totalIPD: { $sum: '$ipd.totalAdmissions' },
        totalDeliveries: { $sum: '$maternalHealth.institutionalDeliveries' },
        totalVaccinations: { $sum: '$immunization.totalVaccinations' },
        avgBedOccupancy: { $avg: '$ipd.bedOccupancyRate' },
        avgPatientSatisfaction: { $avg: '$quality.patientSatisfactionScore' },
        facilitiesReported: { $sum: 1 }
      }
    }
  ]);
};

performanceEntrySchema.statics.getTrends = function(facilityId, months = 12) {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);
  
  return this.find({
    facilityId,
    status: 'approved',
    createdAt: { $gte: startDate }
  }).sort({ 'reportingPeriod.year': 1, 'reportingPeriod.month': 1 });
};

// Instance methods
performanceEntrySchema.methods.approve = function(approvedBy, notes = '') {
  this.status = 'approved';
  this.approvedAt = new Date();
  this.approvedBy = approvedBy;
  if (notes) this.notes = notes;
  return this.save();
};

performanceEntrySchema.methods.reject = function(rejectedBy, reason) {
  this.status = 'rejected';
  this.rejectedAt = new Date();
  this.reviewedBy = rejectedBy;
  this.rejectionReason = reason;
  return this.save();
};

const PerformanceEntry = mongoose.model('PerformanceEntry', performanceEntrySchema);

export default PerformanceEntry;