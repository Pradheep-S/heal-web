import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server Configuration
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database Configuration
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/heal',
  
  // JWT Configuration
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key-change-this-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  
  // Frontend Configuration
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  
  // OpenAI Configuration (Optional)
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  
  // File Upload Configuration
  maxFileSize: process.env.MAX_FILE_SIZE || '10mb',
  uploadPath: process.env.UPLOAD_PATH || './uploads',
  
  // Email Configuration (Placeholder)
  emailFrom: process.env.EMAIL_FROM || 'noreply@heal.test',
  emailService: process.env.EMAIL_SERVICE || 'gmail',
  emailUser: process.env.EMAIL_USER || '',
  emailPass: process.env.EMAIL_PASS || '',
  
  // Security Configuration
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12'),
  
  // Rate Limiting
  rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '15'), // minutes
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100'),
  
  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
  logFile: process.env.LOG_FILE || 'app.log',
  
  // Admin Seeding
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@heal.test',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || 'Passw0rd!',
  seedAdminName: process.env.SEED_ADMIN_NAME || 'System Administrator'
};