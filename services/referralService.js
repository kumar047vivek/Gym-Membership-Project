const Referral = require('../models/Referral');
const Member = require('../models/Member');
const Membership = require('../models/Membership');
const ApiError = require('../utils/ApiError');
const { getLoyaltySettings, recordLoyaltyTransaction } = require('./loyaltyService');
const { runWithTransaction } = require('../utils/transaction');

/**
 * Awards pending referral points for a referred member once an eligible paid
 * membership has been activated. Guarantees reward is issued at most once.
 */
const rewardPendingReferralIfEligible = async ({
  referredMemberId,
  referredMemberName,
  paidAmount,
  staffId = null,
  session = null,
}) => {
  if (Number(paidAmount) <= 0) {
    return null;
  }

  const refQuery = Referral.findOne({ referredMemberId, status: 'pending' });
  if (session) refQuery.session(session);
  const referral = await refQuery;

  if (!referral) {
    return null;
  }

  // Atomically claim the referral so concurrent calls cannot reward twice
  const claimed = await Referral.findOneAndUpdate(
    { _id: referral._id, status: 'pending' },
    { $set: { status: 'rewarded', rewardedAt: new Date() } },
    { new: true, ...(session ? { session } : {}) }
  );

  if (!claimed) {
    return null;
  }

  const description = `Referral bonus for referring ${referredMemberName || 'a new member'}`;

  try {
    await recordLoyaltyTransaction({
      memberId: claimed.referrerId,
      points: claimed.rewardPoints,
      type: 'referral',
      description,
      referenceId: claimed._id,
      idempotencyKey: `referral:${claimed._id}`,
      createdBy: staffId,
      session,
      ignoreDuplicate: true,
    });
  } catch (err) {
    if (!session) {
      await Referral.findByIdAndUpdate(claimed._id, {
        $set: { status: 'pending', rewardedAt: null },
      });
    }
    throw err;
  }

  return claimed;
};

/**
 * Creates a referral relationship between an existing referrer and a new member.
 * Prevents self-referrals and duplicate referral relationships.
 */
const createReferral = async ({ referrerId, referredMemberId, staffId = null, session = null }) => {
  if (String(referrerId) === String(referredMemberId)) {
    throw ApiError.badRequest('A member cannot refer themselves');
  }

  const execute = async (txSession) => {
    const [referrer, referredMember] = await Promise.all([
      Member.findById(referrerId).session(txSession || null),
      Member.findById(referredMemberId).session(txSession || null),
    ]);

    if (!referrer) {
      throw ApiError.notFound('Referrer member not found');
    }
    if (!referredMember) {
      throw ApiError.notFound('Referred member not found');
    }

    const existing = await Referral.findOne({ referredMemberId }).session(txSession || null);
    if (existing) {
      throw ApiError.conflict('This member has already been referred by another member');
    }

    const settings = await getLoyaltySettings(txSession);
    const rewardPoints = settings.referralPoints;

    const docs = await Referral.create(
      [
        {
          referrerId,
          referredMemberId,
          status: 'pending',
          rewardPoints,
          rewardedAt: null,
        },
      ],
      txSession ? { session: txSession } : undefined
    );

    let referral = docs[0];

    // Keep Member.referredBy synchronized
    await Member.findByIdAndUpdate(
      referredMemberId,
      { $set: { referredBy: referrerId } },
      txSession ? { session: txSession } : undefined
    );

    // Check if referred member already has an active paid membership
    const paidMembership = await Membership.findOne({
      memberId: referredMemberId,
      price: { $gt: 0 },
      status: { $ne: 'cancelled' },
    }).session(txSession || null);

    if (paidMembership) {
      const rewarded = await rewardPendingReferralIfEligible({
        referredMemberId,
        referredMemberName: referredMember.name,
        paidAmount: paidMembership.price,
        staffId,
        session: txSession,
      });
      if (rewarded) {
        referral = rewarded;
      }
    }

    return referral;
  };

  if (session !== null && session !== undefined) {
    return execute(session);
  }
  return runWithTransaction(execute);
};

/**
 * Retrieves full referral info for a single member profile (who referred them + who they referred).
 */
const getMemberReferrals = async (memberId) => {
  const [referredByRecord, referredRecords] = await Promise.all([
    Referral.findOne({ referredMemberId: memberId })
      .populate('referrerId', 'name memberCode phone membershipStatus')
      .lean(),
    Referral.find({ referrerId: memberId })
      .sort({ createdAt: -1 })
      .populate('referredMemberId', 'name memberCode phone membershipStatus createdAt')
      .lean(),
  ]);

  const totalRewardPoints = referredRecords
    .filter((r) => r.status === 'rewarded')
    .reduce((sum, r) => sum + (r.rewardPoints || 0), 0);

  return {
    referredBy: referredByRecord,
    referralsMade: referredRecords,
    stats: {
      totalReferred: referredRecords.length,
      rewardedCount: referredRecords.filter((r) => r.status === 'rewarded').length,
      pendingCount: referredRecords.filter((r) => r.status === 'pending').length,
      totalRewardPoints,
    },
  };
};

module.exports = {
  rewardPendingReferralIfEligible,
  createReferral,
  getMemberReferrals,
};
