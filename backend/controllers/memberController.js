const Member = require('../models/Member');
const Membership = require('../models/Membership');
const MembershipPlan = require('../models/MembershipPlan');
const Attendance = require('../models/Attendance');
const LoyaltyTransaction = require('../models/LoyaltyTransaction');
const Referral = require('../models/Referral');
const ApiError = require('../utils/ApiError');
const generateMemberCode = require('../utils/generateMemberCode');
const {
  toNormalizedUTCDate,
  addUTCDays,
  calculateExpiryDate,
  deriveMembershipStatus,
  getRemainingDays,
  EXPIRING_SOON_THRESHOLD_DAYS,
} = require('../utils/calculateExpiry');
const { runWithTransaction } = require('../utils/transaction');
const { createReferral, getMemberReferrals } = require('../services/referralService');
const { getMemberCalendar } = require('../services/attendanceService');
const { getLoyaltyTransactions } = require('../services/loyaltyService');

const enrichMember = (member) => {
  const obj = typeof member.toJSON === 'function' ? member.toJSON() : { ...member };
  const derivedStatus = deriveMembershipStatus(obj.membershipExpiryDate, obj.membershipStatus);
  return {
    ...obj,
    membershipStatus: derivedStatus,
    remainingDays: getRemainingDays(obj.membershipExpiryDate),
  };
};

/**
 * GET /api/members
 * Searchable, filterable, sortable, paginated members listing.
 */
const listMembers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    const todayDate = toNormalizedUTCDate(new Date());
    const expiringCutoff = addUTCDays(todayDate, EXPIRING_SOON_THRESHOLD_DAYS);

    if (req.query.search && req.query.search.trim()) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { phone: regex }, { email: regex }, { memberCode: regex }];
    }

    if (req.query.planId && req.query.planId.trim()) {
      filter.membershipPlanId = req.query.planId.trim();
    }

    // Status filter derived accurately from membership dates (not stale status string)
    const statusFilter = req.query.status;
    if (statusFilter === 'active') {
      filter.membershipStatus = { $ne: 'cancelled' };
      filter.membershipExpiryDate = { $gt: expiringCutoff };
    } else if (statusFilter === 'expiring_soon') {
      filter.membershipStatus = { $ne: 'cancelled' };
      filter.membershipExpiryDate = { $gte: todayDate, $lte: expiringCutoff };
    } else if (statusFilter === 'active_or_expiring') {
      filter.membershipStatus = { $ne: 'cancelled' };
      filter.membershipExpiryDate = { $gte: todayDate };
    } else if (statusFilter === 'expired') {
      filter.membershipStatus = { $ne: 'cancelled' };
      filter.membershipExpiryDate = { $lt: todayDate };
    } else if (statusFilter === 'cancelled') {
      filter.membershipStatus = 'cancelled';
    }

    const sortOrder = req.query.sort === 'oldest' ? 1 : -1;

    const [members, total] = await Promise.all([
      Member.find(filter)
        .sort({ createdAt: sortOrder })
        .skip(skip)
        .limit(limit)
        .populate('membershipPlanId', 'name durationDays price isActive')
        .populate('referredBy', 'name memberCode')
        .lean(),
      Member.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: 'Members retrieved successfully',
      data: {
        members: members.map(enrichMember),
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
 * POST /api/members
 * Registers a new member, assigns initial membership, calculates expiry, and records referral if applicable.
 */
const createMember = async (req, res, next) => {
  try {
    const {
      name,
      phone,
      email = '',
      gender = '',
      dateOfBirth = null,
      address = '',
      emergencyContact = '',
      membershipPlanId,
      membershipStartDate,
      attendanceSchedule,
      referredBy = null,
    } = req.body;

    const normalizedPhone = String(phone).trim();
    const existingPhone = await Member.findOne({ phone: normalizedPhone });
    if (existingPhone) {
      throw ApiError.conflict('A member with this phone number already exists');
    }

    const plan = await MembershipPlan.findById(membershipPlanId);
    if (!plan) {
      throw ApiError.notFound('Selected membership plan not found');
    }
    if (!plan.isActive) {
      throw ApiError.badRequest('Selected membership plan is currently inactive');
    }

    if (referredBy) {
      const referrerExists = await Member.findById(referredBy).select('_id name');
      if (!referrerExists) {
        throw ApiError.notFound('Selected referrer member not found');
      }
    }

    const startDate = toNormalizedUTCDate(membershipStartDate);
    const expiryDate = calculateExpiryDate(startDate, plan.durationDays);
    const derivedStatus = deriveMembershipStatus(expiryDate, 'active');

    const schedule = attendanceSchedule
      ? {
          type: attendanceSchedule.type === 'custom' ? 'custom' : 'daily',
          days:
            attendanceSchedule.type === 'custom'
              ? [...new Set((attendanceSchedule.days || []).map((d) => String(d).toLowerCase()))]
              : [],
          enabled: attendanceSchedule.enabled !== false,
        }
      : { type: 'daily', days: [], enabled: true };

    const result = await runWithTransaction(async (session) => {
      const memberCode = await generateMemberCode(session);

      const memberDocs = await Member.create(
        [
          {
            memberCode,
            name: String(name).trim(),
            phone: normalizedPhone,
            email: email ? String(email).trim().toLowerCase() : '',
            gender: gender || '',
            dateOfBirth: dateOfBirth ? toNormalizedUTCDate(dateOfBirth) : null,
            address: String(address || '').trim(),
            emergencyContact: String(emergencyContact || '').trim(),
            membershipPlanId: plan._id,
            membershipStartDate: startDate,
            membershipExpiryDate: expiryDate,
            membershipStatus: derivedStatus,
            attendanceSchedule: schedule,
            loyaltyPoints: 0,
            referredBy: referredBy || null,
            isActive: true,
          },
        ],
        session ? { session } : undefined
      );

      const member = memberDocs[0];

      await Membership.create(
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
            transactionType: 'initial',
            createdBy: req.user._id,
          },
        ],
        session ? { session } : undefined
      );

      let referral = null;
      if (referredBy) {
        referral = await createReferral({
          referrerId: referredBy,
          referredMemberId: member._id,
          staffId: req.user._id,
          session,
        });
      }

      return { member, referral };
    });

    const populated = await Member.findById(result.member._id)
      .populate('membershipPlanId', 'name durationDays price isActive')
      .populate('referredBy', 'name memberCode phone')
      .lean();

    res.status(201).json({
      success: true,
      message: 'Member registered successfully',
      data: {
        member: enrichMember(populated),
        referral: result.referral,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/members/:id
 */
const getMemberById = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id)
      .populate('membershipPlanId', 'name description durationDays price isActive')
      .populate('referredBy', 'name memberCode phone membershipStatus')
      .lean();

    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const membershipHistory = await Membership.find({ memberId: member._id })
      .sort({ startDate: -1, createdAt: -1 })
      .populate('createdBy', 'name role')
      .lean();

    res.status(200).json({
      success: true,
      message: 'Member details retrieved',
      data: {
        member: enrichMember(member),
        membershipHistory,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/members/:id
 */
const updateMember = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const { name, phone, email, gender, dateOfBirth, address, emergencyContact, isActive } =
      req.body;

    if (phone !== undefined && String(phone).trim() !== member.phone) {
      const normalizedPhone = String(phone).trim();
      const duplicate = await Member.findOne({ phone: normalizedPhone, _id: { $ne: member._id } });
      if (duplicate) {
        throw ApiError.conflict('Another member already uses this phone number');
      }
      member.phone = normalizedPhone;
    }

    if (name !== undefined) member.name = String(name).trim();
    if (email !== undefined) member.email = email ? String(email).trim().toLowerCase() : '';
    if (gender !== undefined) member.gender = gender;
    if (dateOfBirth !== undefined) {
      member.dateOfBirth = dateOfBirth ? toNormalizedUTCDate(dateOfBirth) : null;
    }
    if (address !== undefined) member.address = String(address).trim();
    if (emergencyContact !== undefined) member.emergencyContact = String(emergencyContact).trim();
    if (isActive !== undefined && req.user.role === 'admin') {
      member.isActive = Boolean(isActive);
    }

    await member.save();

    const populated = await Member.findById(member._id)
      .populate('membershipPlanId', 'name durationDays price isActive')
      .populate('referredBy', 'name memberCode phone')
      .lean();

    res.status(200).json({
      success: true,
      message: 'Member updated successfully',
      data: {
        member: enrichMember(populated),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/members/:id (Admin only)
 */
const deleteMember = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    await runWithTransaction(async (session) => {
      const opts = session ? { session } : undefined;
      await Promise.all([
        Membership.deleteMany({ memberId: member._id }, opts),
        Attendance.deleteMany({ memberId: member._id }, opts),
        LoyaltyTransaction.deleteMany({ memberId: member._id }, opts),
        Referral.deleteMany(
          { $or: [{ referrerId: member._id }, { referredMemberId: member._id }] },
          opts
        ),
        Member.updateMany({ referredBy: member._id }, { $set: { referredBy: null } }, opts),
        Member.findByIdAndDelete(member._id, opts),
      ]);
    });

    res.status(200).json({
      success: true,
      message: 'Member deleted successfully',
      data: { id: req.params.id },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/members/:id/attendance
 */
const getMemberAttendance = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id).select('_id name memberCode').lean();
    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { memberId: member._id };
    if (req.query.month && req.query.year) {
      const year = parseInt(req.query.year, 10);
      const month = parseInt(req.query.month, 10);
      const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(year, month, 0, 0, 0, 0, 0));
      filter.checkInDate = { $gte: start, $lte: end };
    }

    const [records, total] = await Promise.all([
      Attendance.find(filter)
        .sort({ checkInDate: -1 })
        .skip(skip)
        .limit(limit)
        .populate('checkedInBy', 'name role')
        .lean(),
      Attendance.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: 'Member attendance retrieved',
      data: {
        records,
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
 * GET /api/members/:id/attendance/calendar?month=1&year=2027
 */
const getMemberAttendanceCalendar = async (req, res, next) => {
  try {
    const calendar = await getMemberCalendar({
      memberId: req.params.id,
      month: req.query.month,
      year: req.query.year,
    });

    res.status(200).json({
      success: true,
      message: 'Attendance calendar data retrieved',
      data: calendar,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/members/:id/attendance-schedule (Admin only)
 */
const updateAttendanceSchedule = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const { type, days = [], enabled = true } = req.body;
    member.attendanceSchedule = {
      type,
      days: type === 'custom' ? [...new Set(days.map((d) => String(d).toLowerCase()))] : [],
      enabled: Boolean(enabled),
    };
    await member.save();

    res.status(200).json({
      success: true,
      message: 'Attendance schedule updated successfully',
      data: {
        attendanceSchedule: member.attendanceSchedule,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/members/:id/loyalty
 */
const getMemberLoyalty = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id).select('_id name memberCode loyaltyPoints');
    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const data = await getLoyaltyTransactions({
      memberId: req.params.id,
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

/**
 * GET /api/members/:id/referrals
 */
const getMemberReferralInfo = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id).select('_id name memberCode');
    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const data = await getMemberReferrals(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Member referral information retrieved',
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listMembers,
  createMember,
  getMemberById,
  updateMember,
  deleteMember,
  getMemberAttendance,
  getMemberAttendanceCalendar,
  updateAttendanceSchedule,
  getMemberLoyalty,
  getMemberReferralInfo,
};
