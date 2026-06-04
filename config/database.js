// ============================================================
// config/database.js
// MongoDB connection configuration using Mongoose
// ============================================================

const mongoose = require('mongoose');

let mongod = null;

const autoSeedDatabase = async () => {
  try {
    const User = require('../models/User');
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('🌱 Database is empty. Seeding default users...');
      const seedUsers = [
        {
          fullName: 'Admin User',
          username: 'admin',
          email: 'admin@demo.com',
          phone: '+1 (555) 000-0001',
          passwordHash: 'Admin@1234',
          role: 'admin',
          isVerified: true,
          isActive: true,
          profileImage: 'default-avatar.png',
          lastLogin: new Date(),
        },
        {
          fullName: 'Demo User',
          username: 'demouser',
          email: 'user@demo.com',
          phone: '+1 (555) 000-0002',
          passwordHash: 'Demo@1234',
          role: 'user',
          isVerified: true,
          isActive: true,
          profileImage: 'default-avatar.png',
          lastLogin: null,
        },
        {
          fullName: 'Jane Smith',
          username: 'janesmith',
          email: 'jane@example.com',
          phone: '+1 (555) 123-4567',
          passwordHash: 'Jane@1234',
          role: 'user',
          isVerified: true,
          isActive: true,
          profileImage: 'default-avatar.png',
          lastLogin: null,
        },
        {
          fullName: 'John Doe',
          username: 'johndoe',
          email: 'john@example.com',
          phone: '+1 (555) 987-6543',
          passwordHash: 'John@1234',
          role: 'user',
          isVerified: false,
          isActive: true,
          profileImage: 'default-avatar.png',
          lastLogin: null,
        },
      ];
      await User.create(seedUsers);
      console.log('✅ Seed users created successfully!');
    }
  } catch (error) {
    console.error(`❌ Failed to auto-seed database: ${error.message}`);
  }
};

const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/auth_system';
    
    console.log(`Connecting to database at ${mongoUri}...`);
    // Attempt connection without deprecated options
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000 // Try for 5 seconds
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

  } catch (error) {
    console.warn(`⚠️  Database connection to ${process.env.MONGO_URI || 'default local'} failed: ${error.message}`);
    console.log('🔄 Falling back to in-memory MongoDB database (MongoMemoryServer)...');
    
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      const memoryUri = mongod.getUri();
      
      const conn = await mongoose.connect(memoryUri);
      console.log(`✅ MongoDB In-Memory Connected: ${conn.connection.host} (${memoryUri})`);
      
      // Auto-seed database if it is in-memory
      await autoSeedDatabase();
    } catch (memError) {
      console.error(`❌ Failed to start in-memory MongoDB: ${memError.message}`);
      // Exit process with failure
      process.exit(1);
    }
  }

  // Handle connection events
  mongoose.connection.on('error', (err) => {
    console.error(`❌ MongoDB connection error: ${err}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('✅ MongoDB reconnected');
  });
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
      console.log('🛑 In-memory MongoDB stopped.');
    }
  } catch (error) {
    console.error(`Error disconnecting database: ${error.message}`);
  }
};

module.exports = connectDB;
