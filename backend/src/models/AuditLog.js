import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  // Action details
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: [
      'CREATE', 'UPDATE', 'DELETE', 'VIEW', 'EXPORT',
      'LOGIN', 'LOGOUT', 'PASSWORD_CHANGE', 'ROLE_CHANGE',
      'APPROVE', 'REJECT', 'SUBMIT', 'DRAFT_SAVE',
      'FILE_UPLOAD', 'FILE_DOWNLOAD', 'BULK_IMPORT'
    ]
  },
  
  // Resource information
  resource: {
    type: {
      type: String,
      required: [true, 'Resource type is required'],
      enum: [
        'User', 'Facility', 'PerformanceEntry', 'Report', 
        'ChatDocument', 'Vector', 'System', 'Auth'
      ]
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
      required: function() {
        return !['LOGIN', 'LOGOUT', 'SYSTEM'].includes(this.action);
      }
    },
    name: String // Human readable name/identifier
  },
  
  // User who performed the action
  user: {
    id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function() {
        return this.action !== 'SYSTEM';
      }
    },
    email: String,
    role: String,
    name: String
  },
  
  // Session and request details
  session: {
    sessionId: String,
    ipAddress: {
      type: String,
      required: true
    },
    userAgent: String,
    requestId: String
  },
  
  // Change details (for UPDATE actions)
  changes: {
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    fields: [String] // Array of changed field names
  },
  
  // Additional context
  metadata: {
    // Location context
    facility: {
      id: mongoose.Schema.Types.ObjectId,
      name: String,
      code: String
    },
    location: {
      district: String,
      state: String,
      subDistrict: String
    },
    
    // Performance entry specific
    reportingPeriod: {
      month: Number,
      year: Number
    },
    
    // File operation specific
    file: {
      filename: String,
      size: Number,
      type: String
    },
    
    // API specific
    endpoint: String,
    method: String,
    statusCode: Number,
    responseTime: Number,
    
    // Additional data
    tags: [String],
    notes: String,
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'LOW'
    }
  },
  
  // Result and status
  result: {
    success: {
      type: Boolean,
      default: true
    },
    error: {
      code: String,
      message: String,
      stack: String
    },
    duration: Number // Operation duration in milliseconds
  },
  
  // Compliance and regulation
  compliance: {
    gdpr: Boolean,
    hipaa: Boolean,
    retention: {
      type: Date,
      default: function() {
        // Default retention: 7 years from now
        const date = new Date();
        date.setFullYear(date.getFullYear() + 7);
        return date;
      }
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
auditLogSchema.index({ createdAt: -1 }); // Most recent first
auditLogSchema.index({ 'user.id': 1, createdAt: -1 }); // User activity
auditLogSchema.index({ action: 1, createdAt: -1 }); // Action-based queries
auditLogSchema.index({ 'resource.type': 1, 'resource.id': 1 }); // Resource tracking
auditLogSchema.index({ 'session.ipAddress': 1 }); // IP-based analysis
auditLogSchema.index({ 'metadata.severity': 1, createdAt: -1 }); // Severity-based
auditLogSchema.index({ 'metadata.location.state': 1, 'metadata.location.district': 1 }); // Location-based
auditLogSchema.index({ 'compliance.retention': 1 }); // For data cleanup

// Text search for logs
auditLogSchema.index({
  action: 'text',
  'user.email': 'text',
  'resource.name': 'text',
  'metadata.notes': 'text'
});

// TTL index for automatic cleanup based on retention policy
auditLogSchema.index({ 'compliance.retention': 1 }, { expireAfterSeconds: 0 });

// Virtual for formatted action description
auditLogSchema.virtual('description').get(function() {
  const user = this.user.name || this.user.email || 'System';
  const resource = this.resource.name || this.resource.id || 'Unknown';
  const action = this.action.toLowerCase().replace('_', ' ');
  
  return `${user} ${action} ${this.resource.type.toLowerCase()} ${resource}`;
});

// Virtual for risk level based on action and context
auditLogSchema.virtual('riskLevel').get(function() {
  const highRiskActions = ['DELETE', 'ROLE_CHANGE', 'BULK_IMPORT'];
  const mediumRiskActions = ['UPDATE', 'APPROVE', 'REJECT', 'PASSWORD_CHANGE'];
  
  if (highRiskActions.includes(this.action)) return 'HIGH';
  if (mediumRiskActions.includes(this.action)) return 'MEDIUM';
  if (!this.result.success) return 'HIGH';
  
  return 'LOW';
});

// Static methods
auditLogSchema.statics.logAction = async function(actionData) {
  try {
    const logEntry = new this(actionData);
    await logEntry.save();
    return logEntry;
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw - audit logging should not break main functionality
    return null;
  }
};

auditLogSchema.statics.getUserActivity = function(userId, limit = 100, skip = 0) {
  return this.find({ 'user.id': userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

auditLogSchema.statics.getResourceHistory = function(resourceType, resourceId, limit = 50) {
  return this.find({
    'resource.type': resourceType,
    'resource.id': resourceId
  })
    .sort({ createdAt: -1 })
    .limit(limit);
};

auditLogSchema.statics.getSecurityEvents = function(startDate, endDate) {
  const securityActions = ['LOGIN', 'LOGOUT', 'PASSWORD_CHANGE', 'ROLE_CHANGE'];
  const query = {
    action: { $in: securityActions },
    createdAt: {
      $gte: startDate,
      $lte: endDate
    }
  };
  
  return this.find(query).sort({ createdAt: -1 });
};

auditLogSchema.statics.getFailedOperations = function(hours = 24) {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  
  return this.find({
    'result.success': false,
    createdAt: { $gte: since }
  }).sort({ createdAt: -1 });
};

auditLogSchema.statics.getLocationActivity = function(location, startDate, endDate) {
  const query = {
    $and: [
      {
        $or: [
          { 'metadata.location.state': location.state },
          { 'metadata.location.district': location.district },
          { 'metadata.location.subDistrict': location.subDistrict }
        ].filter(Boolean)
      }
    ]
  };
  
  if (startDate && endDate) {
    query.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  return this.find(query).sort({ createdAt: -1 });
};

auditLogSchema.statics.getComplianceReport = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          action: '$action',
          resource: '$resource.type'
        },
        count: { $sum: 1 },
        users: { $addToSet: '$user.id' },
        failures: {
          $sum: { $cond: ['$result.success', 0, 1] }
        }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

// Instance methods
auditLogSchema.methods.addContext = function(contextData) {
  Object.assign(this.metadata, contextData);
  return this.save();
};

auditLogSchema.methods.markFailure = function(error) {
  this.result.success = false;
  this.result.error = {
    code: error.code || 'UNKNOWN_ERROR',
    message: error.message,
    stack: error.stack
  };
  return this.save();
};

// Pre-save middleware
auditLogSchema.pre('save', function(next) {
  // Ensure IP address is not sensitive
  if (this.session.ipAddress && this.session.ipAddress.startsWith('192.168.')) {
    this.session.ipAddress = 'INTERNAL';
  }
  
  // Redact sensitive data in changes
  if (this.changes && this.changes.before) {
    this.changes.before = this.redactSensitiveData(this.changes.before);
  }
  if (this.changes && this.changes.after) {
    this.changes.after = this.redactSensitiveData(this.changes.after);
  }
  
  next();
});

// Helper method to redact sensitive information
auditLogSchema.methods.redactSensitiveData = function(data) {
  if (!data || typeof data !== 'object') return data;
  
  const sensitiveFields = ['password', 'token', 'secret', 'key', 'ssn', 'creditCard'];
  const redacted = JSON.parse(JSON.stringify(data));
  
  const redactRecursive = (obj) => {
    for (const key in obj) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        obj[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        redactRecursive(obj[key]);
      }
    }
  };
  
  redactRecursive(redacted);
  return redacted;
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;