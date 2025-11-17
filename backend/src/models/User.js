import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't include password in queries by default
  },
  role: {
    type: String,
    enum: ['faculty', 'sub_district', 'district', 'state', 'admin', 'superadmin'],
    default: 'faculty',
    required: true
  },
  facilityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Facility',
    required: function() {
      return this.role === 'faculty';
    }
  },
  district: {
    type: String,
    required: function() {
      return ['faculty', 'sub_district', 'district'].includes(this.role);
    },
    trim: true
  },
  state: {
    type: String,
    required: function() {
      return ['faculty', 'sub_district', 'district', 'state'].includes(this.role);
    },
    trim: true
  },
  subDistrict: {
    type: String,
    required: function() {
      return ['faculty', 'sub_district'].includes(this.role);
    },
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  refreshToken: {
    type: String,
    select: false
  },
  passwordResetToken: String,
  passwordResetExpires: Date,
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  profile: {
    phone: String,
    department: String,
    designation: String,
    avatar: String
  },
  metadata: {
    loginAttempts: {
      type: Number,
      default: 0
    },
    lockUntil: Date,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ district: 1, state: 1 });
userSchema.index({ facilityId: 1 });
userSchema.index({ isActive: 1 });

// Virtual for role hierarchy level
userSchema.virtual('roleLevel').get(function() {
  const roleLevels = {
    faculty: 1,
    sub_district: 2,
    district: 3,
    state: 4,
    admin: 5,
    superadmin: 6
  };
  return roleLevels[this.role] || 0;
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash password if it's been modified
  if (!this.isModified('password')) return next();
  
  try {
    // Hash password with cost of 12
    this.password = await bcrypt.hash(this.password, 12);
    next();
  } catch (error) {
    next(error);
  }
});

// Instance method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// Instance method to check if user can access data for a location
userSchema.methods.canAccessLocation = function(district, state, subDistrict = null) {
  // Superadmin and admin can access everything
  if (['superadmin', 'admin'].includes(this.role)) {
    return true;
  }
  
  // State level can access all districts in their state
  if (this.role === 'state') {
    return this.state === state;
  }
  
  // District level can access all sub-districts in their district
  if (this.role === 'district') {
    return this.state === state && this.district === district;
  }
  
  // Sub-district level can access their sub-district
  if (this.role === 'sub_district') {
    return this.state === state && 
           this.district === district && 
           this.subDistrict === subDistrict;
  }
  
  // Faculty can only access their facility
  if (this.role === 'faculty') {
    return this.state === state && 
           this.district === district;
  }
  
  return false;
};

// Static method to find users by role hierarchy
userSchema.statics.findByRoleHierarchy = function(role, location = {}) {
  const query = { role, isActive: true };
  
  if (location.state) query.state = location.state;
  if (location.district) query.district = location.district;
  if (location.subDistrict) query.subDistrict = location.subDistrict;
  
  return this.find(query);
};

// Instance method for account lockout
userSchema.methods.incrementLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.metadata.lockUntil && this.metadata.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { 'metadata.lockUntil': 1 },
      $set: { 'metadata.loginAttempts': 1 }
    });
  }
  
  const updates = { $inc: { 'metadata.loginAttempts': 1 } };
  
  // Lock account after 5 attempts for 2 hours
  if (this.metadata.loginAttempts + 1 >= 5 && !this.metadata.lockUntil) {
    updates.$set = { 'metadata.lockUntil': Date.now() + 2 * 60 * 60 * 1000 };
  }
  
  return this.updateOne(updates);
};

// Virtual for account lock status
userSchema.virtual('isLocked').get(function() {
  return !!(this.metadata.lockUntil && this.metadata.lockUntil > Date.now());
});

const User = mongoose.model('User', userSchema);

export default User;