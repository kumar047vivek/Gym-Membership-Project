const Member = require('../models/Member');
const ApiError = require('../utils/ApiError');
const {
  getLoyaltySettings,
  updateLoyaltySettings,
  adjustMemberPoints,
  getLoyaltyTransactions,
} = require('../services/loyaltyService');

/**
 * GET /api/loyalty/settings
 */
const handleGetSettings = async (_req, res, next) => {
  try {
    const settings = await getLoyaltySettings();
    res.status(200).json({
      success: true,
      message: 'Loyalty settings retrieved',
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/loyalty/settings (Admin)
 */
const handleUpdateSettings = async (req, res, next) => {
  try {
    const { visitPoints, renewalPoints, referralPoints } = req.body;
    const settings = await updateLoyaltySettings({
      visitPoints,
      renewalPoints,
      referralPoints,
      updatedBy: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: 'Loyalty settings updated successfully',
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/loyalty/adjust (Admin)
 */
const handleAdjustPoints = async (req, res, next) => {
  try {
    const { memberId, points, description, idempotencyKey } = req.body;
    const result = await adjustMemberPoints({
      memberId,
      points,
      description,
      adminId: req.user._id,
      idempotencyKey,
    });

    res.status(201).json({
      success: true,
      message: `Loyalty points adjusted by ${points > 0 ? `+${points}` : points}`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/loyalty/transactions
 */
const handleListTransactions = async (req, res, next) => {
  try {
    const data = await getLoyaltyTransactions({
      memberId: req.query.memberId,
      type: req.query.type,
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    });

    res.status(200).json({
      success: true,
      message: 'Loyalty transactions retrieved',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/loyalty/member/:memberId
 */
const handleMemberLoyaltyHistory = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.memberId).select('_id name memberCode');
    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const data = await getLoyaltyTransactions({
      memberId: req.params.memberId,
      type: req.query.type,
      page: req.query.page,
      limit: req.query.limit,
    });

    res.status(200).json({
      success: true,
      message: 'Member loyalty history retrieved',
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  handleGetSettings,
  handleUpdateSettings,
  handleAdjustPoints,
  handleListTransactions,
  handleMemberLoyaltyHistory,
};
