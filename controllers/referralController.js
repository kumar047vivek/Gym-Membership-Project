const Referral = require('../models/Referral');
const Member = require('../models/Member');
const ApiError = require('../utils/ApiError');
const { createReferral } = require('../services/referralService');

/**
 * POST /api/referrals
 */
const handleCreateReferral = async (req, res, next) => {
  try {
    const { referrerId, referredMemberId } = req.body;
    const referral = await createReferral({
      referrerId,
      referredMemberId,
      staffId: req.user._id,
    });

    const populated = await Referral.findById(referral._id)
      .populate('referrerId', 'name memberCode phone loyaltyPoints')
      .populate('referredMemberId', 'name memberCode phone membershipStatus')
      .lean();

    res.status(201).json({
      success: true,
      message:
        referral.status === 'rewarded'
          ? `Referral recorded and +${referral.rewardPoints} points awarded to referrer`
          : 'Referral recorded successfully',
      data: { referral: populated },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/referrals
 */
const listReferrals = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status && ['pending', 'rewarded', 'cancelled'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    if (req.query.search && req.query.search.trim()) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingMembers = await Member.find({
        $or: [{ name: regex }, { phone: regex }, { memberCode: regex }],
      })
        .select('_id')
        .lean();
      const ids = matchingMembers.map((m) => m._id);
      filter.$or = [{ referrerId: { $in: ids } }, { referredMemberId: { $in: ids } }];
    }

    const [referrals, total, statsAgg] = await Promise.all([
      Referral.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('referrerId', 'name memberCode phone')
        .populate('referredMemberId', 'name memberCode phone membershipStatus createdAt')
        .lean(),
      Referral.countDocuments(filter),
      Referral.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            points: { $sum: '$rewardPoints' },
          },
        },
      ]),
    ]);

    const summary = {
      total: 0,
      rewarded: 0,
      pending: 0,
      cancelled: 0,
      totalPointsAwarded: 0,
    };
    for (const row of statsAgg) {
      summary[row._id] = row.count;
      summary.total += row.count;
      if (row._id === 'rewarded') {
        summary.totalPointsAwarded = row.points;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Referrals retrieved',
      data: {
        referrals,
        summary,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/referrals/:id
 */
const getReferralById = async (req, res, next) => {
  try {
    const referral = await Referral.findById(req.params.id)
      .populate('referrerId', 'name memberCode phone loyaltyPoints membershipStatus')
      .populate('referredMemberId', 'name memberCode phone membershipStatus membershipStartDate membershipExpiryDate')
      .lean();

    if (!referral) {
      throw ApiError.notFound('Referral record not found');
    }

    res.status(200).json({
      success: true,
      message: 'Referral details retrieved',
      data: { referral },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  handleCreateReferral,
  listReferrals,
  getReferralById,
};
