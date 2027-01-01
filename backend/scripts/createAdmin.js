const { env } = require('../config/environment');
const { connectDB, disconnectDB } = require('../config/db');
const Staff = require('../models/Staff');

const createAdmin = async () => {
  const mongoUri = env.mongoUri;
  const adminName = env.adminName || 'Gym Administrator';
  const adminEmail = env.adminEmail ? env.adminEmail.trim().toLowerCase() : '';
  const adminPassword = env.adminPassword || '';

  if (!mongoUri) {
    console.error('[CREATE ADMIN] Missing MONGO_URI environment variable.');
    process.exit(1);
  }
  if (!adminEmail || !adminPassword) {
    console.error(
      '[CREATE ADMIN] Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables before running this script.'
    );
    process.exit(1);
  }
  if (adminPassword.length < 8) {
    console.error('[CREATE ADMIN] ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  try {
    await connectDB(mongoUri);

    const existing = await Staff.findOne({ email: adminEmail });
    if (existing) {
      console.log(`[CREATE ADMIN] Admin account already exists for ${adminEmail}. No changes made.`);
      return;
    }

    const admin = await Staff.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true,
    });

    console.log(`[CREATE ADMIN] Administrator created successfully: ${admin.email} (${admin.role})`);
  } catch (err) {
    console.error('[CREATE ADMIN] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

if (require.main === module) {
  createAdmin();
}

module.exports = createAdmin;
