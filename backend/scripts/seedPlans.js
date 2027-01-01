const { env } = require('../config/environment');
const { connectDB, disconnectDB } = require('../config/db');
const MembershipPlan = require('../models/MembershipPlan');

const INITIAL_PLANS = [
  {
    name: 'Basic',
    description: 'Essential gym floor access with standard equipment and locker facilities.',
    durationDays: 30,
    price: 1000,
    isActive: true,
  },
  {
    name: 'Premium',
    description: 'Full gym access including cardio zone, strength training, and group classes.',
    durationDays: 30,
    price: 2000,
    isActive: true,
  },
  {
    name: 'Annual',
    description: 'Best-value 12-month membership with full facility access and priority support.',
    durationDays: 365,
    price: 12000,
    isActive: true,
  },
];

const seedPlans = async () => {
  if (!env.mongoUri) {
    console.error('[SEED PLANS] Missing MONGO_URI environment variable.');
    process.exit(1);
  }

  try {
    await connectDB(env.mongoUri);

    for (const plan of INITIAL_PLANS) {
      const existing = await MembershipPlan.findOne({ name: plan.name });
      if (existing) {
        console.log(`[SEED PLANS] Plan "${plan.name}" already exists — skipped.`);
      } else {
        await MembershipPlan.create(plan);
        console.log(`[SEED PLANS] Created plan "${plan.name}" (${plan.durationDays} days, INR ${plan.price}).`);
      }
    }

    console.log('[SEED PLANS] Completed.');
  } catch (err) {
    console.error('[SEED PLANS] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

if (require.main === module) {
  seedPlans();
}

module.exports = { seedPlans, INITIAL_PLANS };
