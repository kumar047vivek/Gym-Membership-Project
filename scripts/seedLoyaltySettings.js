const { env } = require('../config/environment');
const { connectDB, disconnectDB } = require('../config/db');
const LoyaltySettings = require('../models/LoyaltySettings');

const DEFAULT_LOYALTY_SETTINGS = {
  singletonKey: 'global',
  visitPoints: 10,
  renewalPoints: 50,
  referralPoints: 100,
};

const seedLoyaltySettings = async () => {
  if (!env.mongoUri) {
    console.error('[SEED LOYALTY] Missing MONGO_URI environment variable.');
    process.exit(1);
  }

  try {
    await connectDB(env.mongoUri);

    const existing = await LoyaltySettings.findOne({ singletonKey: 'global' });
    if (existing) {
      console.log(
        `[SEED LOYALTY] Settings already exist (visit=${existing.visitPoints}, renewal=${existing.renewalPoints}, referral=${existing.referralPoints}) — skipped.`
      );
    } else {
      await LoyaltySettings.create(DEFAULT_LOYALTY_SETTINGS);
      console.log('[SEED LOYALTY] Default loyalty settings created (visit=10, renewal=50, referral=100).');
    }
  } catch (err) {
    console.error('[SEED LOYALTY] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

if (require.main === module) {
  seedLoyaltySettings();
}

module.exports = { seedLoyaltySettings, DEFAULT_LOYALTY_SETTINGS };
