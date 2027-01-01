const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Staff = require('../models/Staff');
const MembershipPlan = require('../models/MembershipPlan');
const LoyaltySettings = require('../models/LoyaltySettings');
const generateToken = require('../utils/generateToken');
const { resetTransactionSupportCache } = require('../utils/transaction');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'fittrack-test-jwt-secret-key-for-automated-tests-only';
process.env.JWT_EXPIRES_IN = '1d';
process.env.GYM_TIMEZONE = 'Asia/Kolkata';
process.env.CLIENT_URL = 'http://localhost:5173';

let mongoServer;

const startTestDB = async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri);
  resetTransactionSupportCache();
};

const clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

const stopTestDB = async () => {
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
};

const seedTestFixtures = async () => {
  const admin = await Staff.create({
    name: 'Admin Tester',
    email: 'admin@fittrack.test',
    password: 'Password123!',
    role: 'admin',
    isActive: true,
  });

  const staff = await Staff.create({
    name: 'Staff Tester',
    email: 'staff@fittrack.test',
    password: 'Password123!',
    role: 'staff',
    isActive: true,
  });

  const inactiveStaff = await Staff.create({
    name: 'Inactive Staff',
    email: 'inactive@fittrack.test',
    password: 'Password123!',
    role: 'staff',
    isActive: false,
  });

  const basicPlan = await MembershipPlan.create({
    name: 'Basic',
    description: '30 day basic plan',
    durationDays: 30,
    price: 1000,
    isActive: true,
  });

  const annualPlan = await MembershipPlan.create({
    name: 'Annual',
    description: '365 day annual plan',
    durationDays: 365,
    price: 12000,
    isActive: true,
  });

  const settings = await LoyaltySettings.create({
    singletonKey: 'global',
    visitPoints: 10,
    renewalPoints: 50,
    referralPoints: 100,
  });

  return {
    admin,
    staff,
    inactiveStaff,
    adminToken: generateToken(admin),
    staffToken: generateToken(staff),
    basicPlan,
    annualPlan,
    settings,
  };
};

module.exports = {
  startTestDB,
  clearTestDB,
  stopTestDB,
  seedTestFixtures,
};
