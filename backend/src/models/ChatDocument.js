import mongoose from 'mongoose';

const chatDocumentSchema = new mongoose.Schema({
  // Document metadata
  title: {
    type: String,
    required: [true, 'Document title is required'],
    trim: true,
    maxlength: [200, 'Document title cannot exceed 200 characters']
  },
  
  // File information
  file: {
    originalName: {
      type: String,
      required: [true, 'Original filename is required']
    },
    filename: {
      type: String,
      required: [true, 'Stored filename is required']
    },
    path: {
      type: String,
      required: [true, 'File path is required']
    },
    size: {
      type: Number,
      required: [true, 'File size is required'],
      min: [1, 'File size must be positive']
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
      enum: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'text/markdown'
      ]
    },
    encoding: {
      type: String,
      default: 'utf8'
    }
  },
  
  // Content processing
  content: {
    rawText: {
      type: String,
      required: [true, 'Document content is required']
    },
    cleanedText: String,
    wordCount: {
      type: Number,
      min: [0, 'Word count cannot be negative']
    },
    language: {
      type: String,
      default: 'en'
    },
    summary: String
  },
  
  // Processing status
  processing: {
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    progress: {
      type: Number,
      min: [0, 'Progress cannot be negative'],
      max: [100, 'Progress cannot exceed 100'],
      default: 0
    },
    startedAt: Date,
    completedAt: Date,
    error: {
      message: String,
      code: String,
      stack: String
    }
  },
  
  // Vectorization
  vectors: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vector'
  }],
  
  vectorization: {
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    chunksCreated: {
      type: Number,
      default: 0
    },
    embeddingProvider: {
      type: String,
      enum: ['openai', 'local', 'huggingface'],
      default: 'local'
    },
    modelUsed: String,
    completedAt: Date
  },
  
  // Metadata and categorization
  metadata: {
    category: {
      type: String,
      enum: [
        'policy', 'guideline', 'report', 'manual', 
        'research', 'regulation', 'procedure', 'other'
      ],
      default: 'other'
    },
    tags: [String],
    department: String,
    version: String,
    publishedDate: Date,
    author: String,
    source: String,
    relevanceScore: {
      type: Number,
      min: [0, 'Relevance score cannot be negative'],
      max: [1, 'Relevance score cannot exceed 1']
    }
  },
  
  // Access control
  access: {
    visibility: {
      type: String,
      enum: ['public', 'restricted', 'private'],
      default: 'restricted'
    },
    allowedRoles: [{
      type: String,
      enum: ['faculty', 'sub_district', 'district', 'state', 'admin', 'superadmin']
    }],
    allowedUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    location: {
      state: String,
      district: String,
      subDistrict: String
    }
  },
  
  // Usage statistics
  usage: {
    views: {
      type: Number,
      default: 0
    },
    downloads: {
      type: Number,
      default: 0
    },
    chatReferences: {
      type: Number,
      default: 0
    },
    lastAccessed: Date,
    popularityScore: {
      type: Number,
      default: 0
    }
  },
  
  // Upload information
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader is required']
  },
  
  uploadSession: {
    sessionId: String,
    ipAddress: String,
    userAgent: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
chatDocumentSchema.index({ 'uploadedBy': 1, createdAt: -1 });
chatDocumentSchema.index({ 'metadata.category': 1, createdAt: -1 });
chatDocumentSchema.index({ 'processing.status': 1, 'vectorization.status': 1 });
chatDocumentSchema.index({ 'access.visibility': 1, 'access.allowedRoles': 1 });
chatDocumentSchema.index({ 'usage.popularityScore': -1 });
chatDocumentSchema.index({ 'metadata.tags': 1 });

// Text search index
chatDocumentSchema.index({
  title: 'text',
  'content.rawText': 'text',
  'metadata.tags': 'text',
  'metadata.author': 'text'
});

// Compound index for location-based access
chatDocumentSchema.index({
  'access.location.state': 1,
  'access.location.district': 1,
  'access.location.subDistrict': 1
});

// Virtual for file size in human readable format
chatDocumentSchema.virtual('fileSizeFormatted').get(function() {
  const bytes = this.file.size;
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
});

// Virtual for processing progress percentage
chatDocumentSchema.virtual('progressPercentage').get(function() {
  return `${this.processing.progress}%`;
});

// Virtual for estimated reading time
chatDocumentSchema.virtual('readingTime').get(function() {
  if (!this.content.wordCount) return 'Unknown';
  
  const wordsPerMinute = 200;
  const minutes = Math.ceil(this.content.wordCount / wordsPerMinute);
  
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
});

// Pre-save middleware
chatDocumentSchema.pre('save', function(next) {
  // Calculate word count if not set
  if (this.content.rawText && !this.content.wordCount) {
    this.content.wordCount = this.content.rawText
      .split(/\s+/)
      .filter(word => word.length > 0).length;
  }
  
  // Update popularity score based on usage
  const viewsWeight = 0.4;
  const downloadsWeight = 0.3;
  const referencesWeight = 0.3;
  
  this.usage.popularityScore = 
    (this.usage.views * viewsWeight) +
    (this.usage.downloads * downloadsWeight * 10) +
    (this.usage.chatReferences * referencesWeight * 5);
  
  next();
});

// Static methods
chatDocumentSchema.statics.findByCategory = function(category, userRole = null) {
  const query = { 
    'metadata.category': category,
    'processing.status': 'completed'
  };
  
  if (userRole) {
    query.$or = [
      { 'access.visibility': 'public' },
      { 'access.allowedRoles': userRole }
    ];
  }
  
  return this.find(query).sort({ 'usage.popularityScore': -1 });
};

chatDocumentSchema.statics.findAccessibleToUser = function(user) {
  const query = {
    'processing.status': 'completed',
    $or: [
      { 'access.visibility': 'public' },
      { 'access.allowedRoles': user.role },
      { 'access.allowedUsers': user._id }
    ]
  };
  
  // Add location-based filtering for non-admin users
  if (!['admin', 'superadmin'].includes(user.role)) {
    query.$and = [
      {
        $or: [
          { 'access.location': { $exists: false } },
          { 'access.location.state': user.state }
        ]
      }
    ];
    
    if (user.role === 'district' || user.role === 'faculty') {
      query.$and.push({
        $or: [
          { 'access.location.district': { $exists: false } },
          { 'access.location.district': user.district }
        ]
      });
    }
  }
  
  return this.find(query).sort({ 'usage.popularityScore': -1 });
};

chatDocumentSchema.statics.getProcessingQueue = function() {
  return this.find({
    'processing.status': { $in: ['pending', 'processing'] }
  }).sort({ createdAt: 1 });
};

chatDocumentSchema.statics.getMostPopular = function(limit = 10, category = null) {
  const query = { 'processing.status': 'completed' };
  if (category) query['metadata.category'] = category;
  
  return this.find(query)
    .sort({ 'usage.popularityScore': -1 })
    .limit(limit);
};

// Instance methods
chatDocumentSchema.methods.incrementViews = function() {
  this.usage.views += 1;
  this.usage.lastAccessed = new Date();
  return this.save();
};

chatDocumentSchema.methods.incrementDownloads = function() {
  this.usage.downloads += 1;
  this.usage.lastAccessed = new Date();
  return this.save();
};

chatDocumentSchema.methods.incrementChatReferences = function() {
  this.usage.chatReferences += 1;
  return this.save();
};

chatDocumentSchema.methods.updateProcessingStatus = function(status, progress = null, error = null) {
  this.processing.status = status;
  
  if (progress !== null) {
    this.processing.progress = progress;
  }
  
  if (status === 'processing' && !this.processing.startedAt) {
    this.processing.startedAt = new Date();
  }
  
  if (status === 'completed' || status === 'failed') {
    this.processing.completedAt = new Date();
  }
  
  if (error) {
    this.processing.error = error;
  }
  
  return this.save();
};

chatDocumentSchema.methods.updateVectorizationStatus = function(status, data = {}) {
  this.vectorization.status = status;
  
  if (data.chunksCreated) {
    this.vectorization.chunksCreated = data.chunksCreated;
  }
  
  if (data.provider) {
    this.vectorization.embeddingProvider = data.provider;
  }
  
  if (data.model) {
    this.vectorization.modelUsed = data.model;
  }
  
  if (status === 'completed') {
    this.vectorization.completedAt = new Date();
  }
  
  return this.save();
};

chatDocumentSchema.methods.isAccessibleTo = function(user) {
  // Public documents are accessible to everyone
  if (this.access.visibility === 'public') {
    return true;
  }
  
  // Check if user role is allowed
  if (this.access.allowedRoles.includes(user.role)) {
    return true;
  }
  
  // Check if user is specifically allowed
  if (this.access.allowedUsers.some(userId => userId.equals(user._id))) {
    return true;
  }
  
  // Superadmin and admin have access to everything
  if (['superadmin', 'admin'].includes(user.role)) {
    return true;
  }
  
  // Location-based access check
  if (this.access.location) {
    const location = this.access.location;
    
    if (location.state && location.state !== user.state) {
      return false;
    }
    
    if (location.district && location.district !== user.district) {
      return false;
    }
    
    if (location.subDistrict && location.subDistrict !== user.subDistrict) {
      return false;
    }
  }
  
  return false;
};

const ChatDocument = mongoose.model('ChatDocument', chatDocumentSchema);

export default ChatDocument;