const Member = require('../models/Member');
const Membership = require('../models/Membership');
const MembershipPlan = require('../models/MembershipPlan');
const ApiError = require('../utils/ApiError');
const {
  toNormalizedUTCDate,
  addUTCDays,
  calculateExpiryDate,
  deriveMembershipStatus,
  getRemainingDays,
  EXPIRING_SOON_THRESHOLD_DAYS,
} = require('../utils/calculateExpiry');
const { getLoyaltySettings, recordLoyaltyTransaction } = require('./loyaltyService');
const { rewardPendingReferralIfEligible } = require('./referralService');
const { runWithTransaction } = require('../utils/transaction');

/**
 * Assigns an initial or replacement membership to a member.
 */
const assignMembership = async ({ memberId, planId, startDate, staffId }) => {
  return runWithTransaction(async (session) => {
    const [member, plan] = await Promise.all([
      Member.findById(memberId).session(session || null),
      MembershipPlan.findById(planId).session(session || null),
    ]);

    if (!member) throw ApiError.notFound('Member not found');
    if (!plan) throw ApiError.notFound('Membership plan not found');
    if (!plan.isActive) {
      throw ApiError.badRequest('Cannot assign an inactive membership plan');
    }

    const start = toNormalizedUTCDate(startDate);
    const expiry = calculateExpiryDate(start, plan.durationDays);
    const derivedStatus = deriveMembershipStatus(expiry, 'active');

    const docs = await Membership.create(
      [
        {
          memberId: member._id,
          planId: plan._id,
          planNameSnapshot: plan.name,
          durationDaysSnapshot: plan.durationDays,
          startDate: start,
          expiryDate: expiry,
          price: plan.price,
          status: derivedStatus === 'expired' ? 'expired' : 'active',
          transactionType: 'initial',
          createdBy: staffId,
        },
      ],
      session ? { session } : undefined
    );

    const membership = docs[0];

    member.membershipPlanId = plan._id;
    member.membershipStartDate = start;
    member.membershipExpiryDate = expiry;
    member.membershipStatus = derivedStatus;
    await member.save(session ? { session } : undefined);

    // If this is a paid membership and member has a pending referral, reward referrer once
    await rewardPendingReferralIfEligible({
      referredMemberId: member._id,
      referredMemberName: member.name,
      paidAmount: plan.price,
      staffId,
      session,
    });

    return { membership, member };
  });
};

/**
 * Renews a member's membership while preserving previous membership history.
 * - If existing membership is NOT expired: renewal begins immediately after existing expiry date.
 * - If existing membership IS expired: renewal starts from the selected renewal date (default today).
 * Awards renewal loyalty points with unique idempotencyKey to prevent duplicate rewards.
 *
 * Accepts either a memberId or an existing membershipId as targetId.
 */
const renewMembership = async ({ targetId, planId, renewalDate, staffId }) => {
  return runWithTransaction(async (session) => {
    // Support renewing by either Membership._id or Member._id (API route is /memberships/:id/renew)
    let existingMembership = await Membership.findById(targetId).session(session || null);
    let member = null;

    if (existingMembership) {
      member = await Member.findById(existingMembership.memberId).session(session || null);
    } else {
      member = await Member.findById(targetId).session(session || null);
      if (member) {
        existingMembership = await Membership.findOne({
          memberId: member._id,
          status: { $ne: 'cancelled' },
        })
          .sort({ expiryDate: -1 })
          .session(session || null);
      }
    }

    if (!member) {
      throw ApiError.notFound('Member or membership record not found');
    }

    const plan = await MembershipPlan.findById(planId).session(session || null);
    if (!plan) {
      throw ApiError.notFound('Selected renewal plan not found');
    }
    if (!plan.isActive) {
      throw ApiError.badRequest('Cannot renew with an inactive membership plan');
    }

    const today = toNormalizedUTCDate(new Date());
    const selectedRenewalDate = renewalDate ? toNormalizedUTCDate(renewalDate) : today;
    const currentExpiry = member.membershipExpiryDate
      ? toNormalizedUTCDate(member.membershipExpiryDate)
      : null;

    const hasUnexpiredMembership = currentExpiry && currentExpiry.getTime() >= today.getTime();

    const startDate = hasUnexpiredMembership
      ? addUTCDays(currentExpiry, 1)
      : selectedRenewalDate;
    const expiryDate = calculateExpiryDate(startDate, plan.durationDays);
    const derivedStatus = deriveMembershipStatus(expiryDate, 'active');

    const docs = await Membership.create(
      [
        {
          memberId: member._id,
          planId: plan._id,
          planNameSnapshot: plan.name,
          durationDaysSnapshot: plan.durationDays,
          startDate,
          expiryDate,
          price: plan.price,
          status: derivedStatus === 'expired' ? 'expired' : 'active',
          transactionType: 'renewal',
          createdBy: staffId,
        },
      ],
      session ? { session } : undefined
    );

    const newMembership = docs[0];

    // Keep member's current membership reflecting the latest coverage window
    if (!hasUnexpiredMembership) {
      member.membershipStartDate = startDate;
    }
    member.membershipPlanId = plan._id;
    member.membershipExpiryDate = expiryDate;
    member.membershipStatus = derivedStatus;
    await member.save(session ? { session } : undefined);

    // Award renewal loyalty points (idempotency prevents duplicate rewards)
    const settings = await getLoyaltySettings(session);
    let loyaltyResult = null;
    if (settings.renewalPoints > 0) {
      loyaltyResult = await recordLoyaltyTransaction({
        memberId: member._id,
        points: settings.renewalPoints,
        type: 'renewal',
        description: `Membership renewal bonus (${plan.name})`,
        referenceId: newMembership._id,
        idempotencyKey: `renewal:${newMembership._id}`,
        createdBy: staffId,
        session,
        ignoreDuplicate: true,
      });
    }

    // Trigger pending referral reward if member previously registered on a free plan
    await rewardPendingReferralIfEligible({
      referredMemberId: member._id,
      referredMemberName: member.name,
      paidAmount: plan.price,
      staffId,
      session,
    });

    return {
      membership: newMembership,
      member: {
        ...member.toJSON(),
        loyaltyPoints: loyaltyResult ? loyaltyResult.loyaltyPoints : member.loyaltyPoints,
        remainingDays: getRemainingDays(expiryDate),
      },
      pointsAwarded: loyaltyResult ? settings.renewalPoints : 0,
    };
  });
};

/**
 * Returns members whose memberships are expiring within the next 7 days (inclusive of today).
 */
const getExpiringMemberships = async ({ days = EXPIRING_SOON_THRESHOLD_DAYS, limit = 50 } = {}) => {
  const today = toNormalizedUTCDate(new Date());
  const cutoff = addUTCDays(today, Number(days));

  const members = await Member.find({
    membershipStatus: { $ne: 'cancelled' },
    membershipExpiryDate: { $gte: today, $lte: cutoff },
  })
    .sort({ membershipExpiryDate: 1 })
    .limit(Math.min(100, parseInt(limit, 10) || 50))
    .populate('membershipPlanId', 'name durationDays price')
    .lean();

  return members.map((m) => ({
    ...m,
    membershipStatus: deriveMembershipStatus(m.membershipExpiryDate, m.membershipStatus),
    remainingDays: getRemainingDays(m.membershipExpiryDate),
  }));
};

/**
 * Returns members whose memberships have expired (date-derived).
 */
const getExpiredMemberships = async ({ page = 1, limit = 20, search = '' } = {}) => {
  const today = toNormalizedUTCDate(new Date());
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = {
    membershipStatus: { $ne: 'cancelled' },
    membershipExpiryDate: { $lt: today },
  };

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { phone: regex }, { memberCode: regex }, { email: regex }];
  }

  const [members, total] = await Promise.all([
    Member.find(filter)
      .sort({ membershipExpiryDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('membershipPlanId', 'name durationDays price')
      .lean(),
    Member.countDocuments(filter),
  ]);

  return {
    members: members.map((m) => ({
      ...m,
      membershipStatus: 'expired',
      remainingDays: getRemainingDays(m.membershipExpiryDate),
    })),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1,
    },
  };
};

module.exports = {
  assignMembership,
  renewMembership,
  getExpiringMemberships,
  getExpiredMemberships,
};
