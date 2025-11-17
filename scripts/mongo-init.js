// MongoDB initialization script
// This script runs when the database is first created

// Create the main database
db = db.getSiblingDB('heal_db');

// Create application user
db.createUser({
  user: 'heal_user',
  pwd: 'heal_app_password',
  roles: [
    {
      role: 'readWrite',
      db: 'heal_db'
    }
  ]
});

// Create collections with basic structure
db.createCollection('users');
db.createCollection('facilities');
db.createCollection('performanceentries');
db.createCollection('auditlogs');
db.createCollection('chatdocuments');
db.createCollection('vectors');

// Create indexes for better performance
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "role": 1 });
db.users.createIndex({ "district": 1, "state": 1 });

db.facilities.createIndex({ "code": 1 }, { unique: true });
db.facilities.createIndex({ "type": 1 });
db.facilities.createIndex({ "address.district": 1, "address.state": 1 });
db.facilities.createIndex({ "isActive": 1 });

db.performanceentries.createIndex({ "facilityId": 1 });
db.performanceentries.createIndex({ "month": 1, "year": 1 });
db.performanceentries.createIndex({ "createdAt": -1 });

db.auditlogs.createIndex({ "userId": 1 });
db.auditlogs.createIndex({ "action": 1 });
db.auditlogs.createIndex({ "timestamp": -1 });

db.chatdocuments.createIndex({ "uploadedBy": 1 });
db.chatdocuments.createIndex({ "uploadedAt": -1 });

db.vectors.createIndex({ "documentId": 1 });
db.vectors.createIndex({ "chunkIndex": 1 });

print('Database initialization completed successfully');
print('Collections created with appropriate indexes');
print('Application user created with readWrite permissions');