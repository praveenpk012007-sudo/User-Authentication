// ============================================================
// utils/seeder.js
// Database seeder - creates demo admin and user accounts
// Run with: npm run seed
// ============================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/database');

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

const seed = async () => {
  try {
    await connectDB();
    console.log('\n🌱 Starting database seeder...\n');

    // Clear existing users
    await User.deleteMany({});
    console.log('🗑️  Cleared existing users');

    // Create seed users (passwords hashed by pre-save hook)
    const createdUsers = await User.create(seedUsers);
    console.log(`✅ Created ${createdUsers.length} seed users:\n`);

    createdUsers.forEach((u) => {
      console.log(`   👤 ${u.role.toUpperCase()} | ${u.email} | Password: ${
        u.email === 'admin@demo.com' ? 'Admin@1234' :
        u.email === 'user@demo.com' ? 'Demo@1234' :
        u.email === 'jane@example.com' ? 'Jane@1234' : 'John@1234'
      }`);
    });

    console.log('\n====================================================');
    console.log('🎉 Seeder completed successfully!');
    console.log('====================================================');
    console.log('Login credentials:');
    console.log('  Admin : admin@demo.com  / Admin@1234');
    console.log('  User  : user@demo.com   / Demo@1234');
    console.log('====================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeder failed:', error.message);
    process.exit(1);
  }
};

seed();
