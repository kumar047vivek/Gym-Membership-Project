const MembershipPlan = require('../models/MembershipPlan');
const Membership = require('../models/Membership');
const Member = require('../models/Member');
const ApiError = require('../utils/ApiError');
const { deriveMembershipStatus, getRemainingDays } = require('../utils/calculateExpiry');
const {
  assignMembership,
  renewMembership,
  getExpiringMemberships,
  getExpiredMemberships,
} = require('../services/membershipService');

/**
 * GET /api/plans
 */
const listPlans = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.activeOnly === 'true') {
      filter.isActive = true;
    }

    const plans = await MembershipPlan.find(filter).sort({ price: 1, createdAt: 1 }).lean();

    // Include count of members referencing each plan so admin UI knows before deactivating
    const counts = await Membership.aggregate([
      { $group: { _id: '$planId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = plans.map((plan) => ({
      ...plan,
      membershipCount: countMap.get(String(plan._id)) || 0,
    }));

    res.status(200).json({
      success: true,
      message: 'Membership plans retrieved',
      data: { plans: enriched },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/plans (Admin)
 */
const createPlan = async (req, res, next) => {
  try {
    const { name, description = '', durationDays, price, isActive = true } = req.body;
    const plan = await MembershipPlan.create({
      name: String(name).trim(),
      description: String(description).trim(),
      durationDays: parseInt(durationDays, 10),
      price: Number(price),
      isActive: Boolean(isActive),
    });

    res.status(201).json({
      success: true,
      message: 'Membership plan created successfully',
      data: { plan },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/plans/:id
 */
const getPlanById = async (req, res, next) => {
  try {
    const plan = await MembershipPlan.findById(req.params.id).lean();
    if (!plan) {
      throw ApiError.notFound('Membership plan not found');
    }

    const membershipCount = await Membership.countDocuments({ planId: plan._id });
    res.status(200).json({
      success: true,
      message: 'Membership plan retrieved',
      data: { plan: { ...plan, membershipCount } },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/plans/:id (Admin)
 */
const updatePlan = async (req, res, next) => {
  try {
    const plan = await MembershipPlan.findById(req.params.id);
    if (!plan) {
      throw ApiError.notFound('Membership plan not found');
    }

    const { name, description, durationDays, price, isActive } = req.body;
    if (name !== undefined) plan.name = String(name).trim();
    if (description !== undefined) plan.description = String(description).trim();
    if (durationDays !== undefined) plan.durationDays = parseInt(durationDays, 10);
    if (price !== undefined) plan.price = Number(price);
    if (isActive !== undefined) plan.isActive = Boolean(isActive);

    await plan.save();

    res.status(200).json({
      success: true,
      message: 'Membership plan updated successfully',
      data: { plan },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/plans/:id/status (Admin)
 */
const togglePlanStatus = async (req, res, next) => {
  try {
    const plan = await MembershipPlan.findById(req.params.id);
    if (!plan) {
      throw ApiError.notFound('Membership plan not found');
    }

    plan.isActive =
      typeof req.body.isActive === 'boolean' ? req.body.isActive : !plan.isActive;
    await plan.save();

    res.status(200).json({
      success: true,
      message: `Membership plan ${plan.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { plan },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/memberships
 */
const listMemberships = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.memberId) filter.memberId = req.query.memberId;
    if (req.query.planId) filter.planId = req.query.planId;
    if (req.query.transactionType && ['initial', 'renewal'].includes(req.query.transactionType)) {
      filter.transactionType = req.query.transactionType;
    }

    if (req.query.search && req.query.search.trim()) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingMembers = await Member.find({
        $or: [{ name: regex }, { phone: regex }, { memberCode: regex }],
      })
        .select('_id')
        .lean();
      filter.memberId = { $in: matchingMembers.map((m) => m._id) };
    }

    const [memberships, total] = await Promise.all([
      Membership.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('memberId', 'name memberCode phone membershipExpiryDate membershipStatus')
        .populate('planId', 'name durationDays price isActive')
        .populate('createdBy', 'name role')
        .lean(),
      Membership.countDocuments(filter),
    ]);

    const enriched = memberships.map((item) => ({
      ...item,
      derivedStatus: deriveMembershipStatus(item.expiryDate, item.status),
      remainingDays: getRemainingDays(item.expiryDate),
    }));

    res.status(200).json({
      success: true,
      message: 'Membership history retrieved',
      data: {
        memberships: enriched,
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
 * POST /api/memberships/assign
 */
const handleAssignMembership = async (req, res, next) => {
  try {
    const result = await assignMembership({
      memberId: req.body.memberId,
      planId: req.body.planId,
      startDate: req.body.startDate,
      staffId: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Membership assigned successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/memberships/:id/renew
 */
const handleRenewMembership = async (req, res, next) => {
  try {
    const result = await renewMembership({
      targetId: req.params.id,
      planId: req.body.planId,
      renewalDate: req.body.renewalDate,
      staffId: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: `Membership renewed successfully${
        result.pointsAwarded > 0 ? ` (+${result.pointsAwarded} loyalty points awarded)` : ''
      }`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/memberships/expiring
 */
const handleExpiringMemberships = async (req, res, next) => {
  try {
    const members = await getExpiringMemberships({
      days: req.query.days || 7,
      limit: req.query.limit || 50,
    });

    res.status(200).json({
      success: true,
      message: 'Expiring memberships retrieved',
      data: { members },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/memberships/expired
 */
const handleExpiredMemberships = async (req, res, next) => {
  try {
    const result = await getExpiredMemberships({
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
    });

    res.status(200).json({
      success: true,
      message: 'Expired memberships retrieved',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listPlans,
  createPlan,
  getPlanById,
  updatePlan,
  togglePlanStatus,
  listMemberships,
  handleAssignMembership,
  handleRenewMembership,
  handleExpiringMemberships,
  handleExpiredMemberships,
};
