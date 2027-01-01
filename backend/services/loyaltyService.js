const crypto = require('crypto');
const Member = require('../models/Member');
const LoyaltySettings = require('../models/LoyaltySettings');
const LoyaltyTransaction = require('../models/LoyaltyTransaction');
const ApiError = require('../utils/ApiError');
const { runWithTransaction } = require('../utils/transaction');

const DEFAULT_SETTINGS = {
  visitPoints: 10,
  renewalPoints: 50,
  referralPoints: 100,
};

/**
 * Fetches global loyalty settings, creating the default singleton document if absent.
 */
const getLoyaltySettings = async (session = null) => {
  const query = LoyaltySettings.findOne({ singletonKey: 'global' });
  if (session) query.session(session);
  let settings = await query;

  if (!settings) {
    try {
      const created = await LoyaltySettings.create(
        [{ singletonKey: 'global', ...DEFAULT_SETTINGS }],
        session ? { session } : undefined
      );
      settings = created[0];
    } catch (err) {
      if (err.code === 11000) {
        const retry = LoyaltySettings.findOne({ singletonKey: 'global' });
        if (session) retry.session(session);
        settings = await retry;
      } else {
        throw err;
      }
    }
  }

  return settings;
};

/**
 * Updates global loyalty settings (admin only).
 */
const updateLoyaltySettings = async ({ visitPoints, renewalPoints, referralPoints, updatedBy }) => {
  const update = { updatedBy };
  if (visitPoints !== undefined) update.visitPoints = Number(visitPoints);
  if (renewalPoints !== undefined) update.renewalPoints = Number(renewalPoints);
  if (referralPoints !== undefined) update.referralPoints = Number(referralPoints);

  const settings = await LoyaltySettings.findOneAndUpdate(
    { singletonKey: 'global' },
    { $set: update, $setOnInsert: { singletonKey: 'global' } },
    { new: true, upsert: true, runValidators: true }
  );

  return settings;
};

/**
 * Atomically records a loyalty transaction and updates the member's points balance.
 * Uses idempotencyKey to guarantee duplicate rewards for the same event are impossible.
 * Prevents member points balance from dropping below zero.
 */
const recordLoyaltyTransaction = async ({
  memberId,
  points,
  type,
  description,
  referenceId = null,
  idempotencyKey,
  createdBy = null,
  session = null,
  ignoreDuplicate = false,
}) => {
  const numericPoints = Number(points);
  if (!Number.isFinite(numericPoints) || numericPoints === 0) {
    throw ApiError.badRequest('Points adjustment must be a non-zero number');
  }

  const key = idempotencyKey || `${type}:${memberId}:${crypto.randomUUID()}`;

  // Pre-check for existing transaction with same idempotency key
  const existingQuery = LoyaltyTransaction.findOne({ idempotencyKey: key });
  if (session) existingQuery.session(session);
  const existing = await existingQuery;

  if (existing) {
    if (ignoreDuplicate) {
      const memberQuery = Member.findById(memberId).select('loyaltyPoints');
      if (session) memberQuery.session(session);
      const m = await memberQuery;
      return { transaction: existing, loyaltyPoints: m?.loyaltyPoints ?? 0, duplicate: true };
    }
    throw ApiError.conflict('Loyalty reward for this event has already been recorded');
  }

  // Atomically update member balance first (enforces non-negative balance for deductions)
  const filter = { _id: memberId };
  if (numericPoints < 0) {
    filter.loyaltyPoints = { $gte: Math.abs(numericPoints) };
  }

  const updatedMember = await Member.findOneAndUpdate(
    filter,
    { $inc: { loyaltyPoints: numericPoints } },
    { new: true, runValidators: true, ...(session ? { session } : {}) }
  );

  if (!updatedMember) {
    const checkExists = await Member.findById(memberId)
      .select('loyaltyPoints')
      .session(session || null);
    if (!checkExists) {
      throw ApiError.notFound('Member not found');
    }
    throw ApiError.badRequest(
      `Insufficient loyalty points balance. Current balance: ${checkExists.loyaltyPoints}`
    );
  }

  let transaction;
  try {
    const docs = await LoyaltyTransaction.create(
      [
        {
          memberId,
          points: numericPoints,
          type,
          description,
          referenceId,
          idempotencyKey: key,
          createdBy,
        },
      ],
      session ? { session } : undefined
    );
    transaction = docs[0];
  } catch (err) {
    // Compensate balance if not in a transaction and unique index prevented duplicate insert
    if (!session) {
      await Member.findByIdAndUpdate(memberId, { $inc: { loyaltyPoints: -numericPoints } });
    }
    if (err.code === 11000 && ignoreDuplicate) {
      const dup = await LoyaltyTransaction.findOne({ idempotencyKey: key });
      const fresh = await Member.findById(memberId).select('loyaltyPoints');
      return { transaction: dup, loyaltyPoints: fresh?.loyaltyPoints ?? 0, duplicate: true };
    }
    throw err;
  }

  return {
    transaction,
    loyaltyPoints: updatedMember.loyaltyPoints,
    duplicate: false,
  };
};

/**
 * Performs a manual positive or negative adjustment by an administrator.
 */
const adjustMemberPoints = async ({
  memberId,
  points,
  description,
  adminId,
  idempotencyKey,
}) => {
  const numericPoints = Number(points);
  if (!Number.isFinite(numericPoints) || numericPoints === 0) {
    throw ApiError.badRequest('Points must be a non-zero number');
  }
  if (!description || !description.trim()) {
    throw ApiError.badRequest('A description/reason is required for manual adjustments');
  }

  const key = idempotencyKey
    ? `adjustment:${idempotencyKey}`
    : `adjustment:${memberId}:${crypto.randomUUID()}`;

  return runWithTransaction(async (session) => {
    const result = await recordLoyaltyTransaction({
      memberId,
      points: numericPoints,
      type: 'adjustment',
      description: description.trim(),
      idempotencyKey: key,
      createdBy: adminId,
      session,
    });

    return {
      transaction: result.transaction,
      loyaltyPoints: result.loyaltyPoints,
    };
  });
};

/**
 * Fetches paginated loyalty transactions across all members or for a specific member,
 * along with categorized point totals when a memberId is provided.
 */
const getLoyaltyTransactions = async ({
  memberId,
  type,
  search,
  page = 1,
  limit = 20,
}) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (memberId) filter.memberId = memberId;
  if (type && ['visit', 'renewal', 'referral', 'adjustment'].includes(type)) {
    filter.type = type;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchingMembers = await Member.find({
      $or: [{ name: regex }, { phone: regex }, { memberCode: regex }],
    })
      .select('_id')
      .lean();
    const memberIds = matchingMembers.map((m) => m._id);

    if (filter.memberId) {
      filter.description = regex;
    } else {
      filter.$or = [{ description: regex }, { memberId: { $in: memberIds } }];
    }
  }

  const [transactions, total] = await Promise.all([
    LoyaltyTransaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('memberId', 'name memberCode phone loyaltyPoints')
      .populate('createdBy', 'name email role')
      .lean(),
    LoyaltyTransaction.countDocuments(filter),
  ]);

  let breakdown = null;
  if (memberId) {
    const memberDoc = await Member.findById(memberId).select('loyaltyPoints').lean();
    const mongoose = require('mongoose');
    const agg = await LoyaltyTransaction.aggregate([
      { $match: { memberId: new mongoose.Types.ObjectId(memberId) } },
      { $group: { _id: '$type', total: { $sum: '$points' } } },
    ]);

    const totals = {
      visit: 0,
      renewal: 0,
      referral: 0,
      adjustment: 0,
    };
    for (const row of agg) {
      totals[row._id] = row.total;
    }

    breakdown = {
      currentPoints: memberDoc?.loyaltyPoints ?? 0,
      visitPoints: totals.visit,
      renewalPoints: totals.renewal,
      referralPoints: totals.referral,
      adjustmentPoints: totals.adjustment,
    };
  }

  return {
    transactions,
    breakdown,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1,
    },
  };
};

module.exports = {
  DEFAULT_SETTINGS,
  getLoyaltySettings,
  updateLoyaltySettings,
  recordLoyaltyTransaction,
  adjustMemberPoints,
  getLoyaltyTransactions,
};
