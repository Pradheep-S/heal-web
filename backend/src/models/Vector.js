import mongoose from 'mongoose';

const vectorSchema = new mongoose.Schema({
  // Document reference
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatDocument',
    required: [true, 'Document ID is required']
  },
  
  // Content chunk information
  content: {
    text: {
      type: String,
      required: [true, 'Vector content text is required'],
      maxlength: [10000, 'Vector content cannot exceed 10000 characters']
    },
    chunkIndex: {
      type: Number,
      required: [true, 'Chunk index is required'],
      min: [0, 'Chunk index cannot be negative']
    },
    startPosition: {
      type: Number,
      required: [true, 'Start position is required'],
      min: [0, 'Start position cannot be negative']
    },
    endPosition: {
      type: Number,
      required: [true, 'End position is required'],
      min: [0, 'End position cannot be negative']
    },
    wordCount: {
      type: Number,
      min: [0, 'Word count cannot be negative']
    }
  },
  
  // Vector embedding
  embedding: {
    vector: {
      type: [Number],
      required: [true, 'Embedding vector is required'],
      validate: {
        validator: function(v) {
          return v && v.length > 0 && v.length <= 2048; // Reasonable vector size limit
        },
        message: 'Embedding vector must be non-empty and not exceed 2048 dimensions'
      }
    },
    dimensions: {
      type: Number,
      required: [true, 'Vector dimensions is required'],
      min: [1, 'Vector must have at least 1 dimension'],
      max: [2048, 'Vector cannot exceed 2048 dimensions']
    },
    model: {
      type: String,
      required: [true, 'Embedding model is required'],
      enum: [
        'text-embedding-ada-002',
        'text-embedding-3-small',
        'text-embedding-3-large',
        'sentence-transformers/all-MiniLM-L6-v2',
        'sentence-transformers/all-mpnet-base-v2',
        'local-embedding-model'
      ]
    },
    provider: {
      type: String,
      required: [true, 'Embedding provider is required'],
      enum: ['openai', 'huggingface', 'local']
    }
  },
  
  // Metadata for enhanced search
  metadata: {
    category: {
      type: String,
      enum: [
        'policy', 'guideline', 'report', 'manual',
        'research', 'regulation', 'procedure', 'other'
      ]
    },
    tags: [String],
    section: String, // e.g., "Introduction", "Chapter 1", "Conclusion"
    pageNumber: Number,
    importance: {
      type: Number,
      min: [0, 'Importance cannot be negative'],
      max: [1, 'Importance cannot exceed 1'],
      default: 0.5
    },
    language: {
      type: String,
      default: 'en'
    },
    entities: [{
      type: String,
      value: String,
      confidence: Number
    }],
    keywords: [String]
  },
  
  // Search optimization
  searchOptimization: {
    // TF-IDF scores for important terms
    termFrequency: mongoose.Schema.Types.Mixed,
    
    // Semantic similarity cache
    similarityCache: [{
      vectorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vector'
      },
      similarity: Number,
      computedAt: Date
    }],
    
    // Search performance metrics
    queryCount: {
      type: Number,
      default: 0
    },
    avgRelevanceScore: {
      type: Number,
      default: 0
    },
    lastQueried: Date
  },
  
  // Access control (inherited from parent document but can be overridden)
  access: {
    visibility: {
      type: String,
      enum: ['public', 'restricted', 'private'],
      default: 'restricted'
    },
    location: {
      state: String,
      district: String,
      subDistrict: String
    }
  },
  
  // Quality and validation
  quality: {
    score: {
      type: Number,
      min: [0, 'Quality score cannot be negative'],
      max: [1, 'Quality score cannot exceed 1'],
      default: 0.5
    },
    flags: [{
      type: {
        type: String,
        enum: ['duplicate', 'low_quality', 'incomplete', 'outdated']
      },
      description: String,
      severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'low'
      }
    }],
    validated: {
      type: Boolean,
      default: false
    },
    validatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    validatedAt: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient vector search and retrieval
vectorSchema.index({ documentId: 1, 'content.chunkIndex': 1 });
vectorSchema.index({ 'metadata.category': 1, 'metadata.tags': 1 });
vectorSchema.index({ 'searchOptimization.queryCount': -1 });
vectorSchema.index({ 'quality.score': -1, 'quality.validated': 1 });
vectorSchema.index({ 'access.visibility': 1, 'access.location.state': 1 });

// Compound index for location-based filtering
vectorSchema.index({
  'access.location.state': 1,
  'access.location.district': 1,
  'access.location.subDistrict': 1
});

// Text search index
vectorSchema.index({
  'content.text': 'text',
  'metadata.tags': 'text',
  'metadata.keywords': 'text'
});

// Virtual for content preview
vectorSchema.virtual('preview').get(function() {
  const maxLength = 150;
  if (this.content.text.length <= maxLength) {
    return this.content.text;
  }
  return this.content.text.substring(0, maxLength) + '...';
});

// Virtual for vector magnitude (L2 norm)
vectorSchema.virtual('magnitude').get(function() {
  if (!this.embedding.vector || this.embedding.vector.length === 0) {
    return 0;
  }
  
  const sumOfSquares = this.embedding.vector.reduce((sum, val) => sum + (val * val), 0);
  return Math.sqrt(sumOfSquares);
});

// Pre-save middleware
vectorSchema.pre('save', function(next) {
  // Calculate word count if not set
  if (this.content.text && !this.content.wordCount) {
    this.content.wordCount = this.content.text
      .split(/\s+/)
      .filter(word => word.length > 0).length;
  }
  
  // Validate embedding dimensions match vector length
  if (this.embedding.vector && this.embedding.dimensions) {
    if (this.embedding.vector.length !== this.embedding.dimensions) {
      return next(new Error('Embedding vector length does not match specified dimensions'));
    }
  }
  
  // Set vector dimensions based on actual vector length
  if (this.embedding.vector && !this.embedding.dimensions) {
    this.embedding.dimensions = this.embedding.vector.length;
  }
  
  next();
});

// Static methods for vector search
vectorSchema.statics.searchBySimilarity = async function(queryVector, threshold = 0.7, limit = 10, filters = {}) {
  // This is a placeholder for actual vector similarity search
  // In production, you would use MongoDB Atlas Vector Search or similar service
  
  const baseQuery = { 
    'quality.validated': true,
    'embedding.vector': { $exists: true },
    ...filters
  };
  
  // For demo purposes, return most recently created vectors
  return this.find(baseQuery)
    .populate('documentId', 'title metadata.category')
    .sort({ createdAt: -1 })
    .limit(limit);
};

vectorSchema.statics.findByDocument = function(documentId) {
  return this.find({ documentId })
    .sort({ 'content.chunkIndex': 1 });
};

vectorSchema.statics.findByCategory = function(category, limit = 50) {
  return this.find({ 
    'metadata.category': category,
    'quality.validated': true
  })
    .populate('documentId', 'title')
    .sort({ 'quality.score': -1 })
    .limit(limit);
};

vectorSchema.statics.getPopularVectors = function(limit = 20) {
  return this.find({
    'quality.validated': true,
    'searchOptimization.queryCount': { $gt: 0 }
  })
    .sort({ 'searchOptimization.queryCount': -1, 'searchOptimization.avgRelevanceScore': -1 })
    .populate('documentId', 'title metadata.category')
    .limit(limit);
};

// Instance methods
vectorSchema.methods.updateSearchMetrics = function(relevanceScore) {
  this.searchOptimization.queryCount += 1;
  this.searchOptimization.lastQueried = new Date();
  
  // Update average relevance score
  const currentAvg = this.searchOptimization.avgRelevanceScore || 0;
  const count = this.searchOptimization.queryCount;
  this.searchOptimization.avgRelevanceScore = 
    ((currentAvg * (count - 1)) + relevanceScore) / count;
  
  return this.save();
};

vectorSchema.methods.validateQuality = function(validatedBy, score = null) {
  this.quality.validated = true;
  this.quality.validatedBy = validatedBy;
  this.quality.validatedAt = new Date();
  
  if (score !== null) {
    this.quality.score = score;
  }
  
  return this.save();
};

vectorSchema.methods.addQualityFlag = function(type, description, severity = 'low') {
  this.quality.flags.push({
    type,
    description,
    severity
  });
  
  // Adjust quality score based on flags
  if (severity === 'high') {
    this.quality.score = Math.max(0, this.quality.score - 0.3);
  } else if (severity === 'medium') {
    this.quality.score = Math.max(0, this.quality.score - 0.1);
  }
  
  return this.save();
};

vectorSchema.methods.calculateSimilarity = function(otherVector) {
  // Cosine similarity calculation
  if (!this.embedding.vector || !otherVector.embedding.vector) {
    return 0;
  }
  
  if (this.embedding.vector.length !== otherVector.embedding.vector.length) {
    return 0;
  }
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < this.embedding.vector.length; i++) {
    dotProduct += this.embedding.vector[i] * otherVector.embedding.vector[i];
    normA += this.embedding.vector[i] * this.embedding.vector[i];
    normB += otherVector.embedding.vector[i] * otherVector.embedding.vector[i];
  }
  
  if (normA === 0 || normB === 0) {
    return 0;
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

vectorSchema.methods.isAccessibleTo = function(user) {
  // Public vectors are accessible to everyone
  if (this.access.visibility === 'public') {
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
  
  return true;
};

// Aggregation helpers
vectorSchema.statics.getStatistics = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        totalVectors: { $sum: 1 },
        totalDocuments: { $addToSet: '$documentId' },
        avgQualityScore: { $avg: '$quality.score' },
        validatedVectors: {
          $sum: { $cond: ['$quality.validated', 1, 0] }
        },
        byCategory: {
          $push: '$metadata.category'
        },
        byProvider: {
          $push: '$embedding.provider'
        }
      }
    },
    {
      $addFields: {
        uniqueDocuments: { $size: '$totalDocuments' }
      }
    }
  ]);
};

const Vector = mongoose.model('Vector', vectorSchema);

export default Vector;