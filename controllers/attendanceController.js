const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const ApiError = require('../utils/ApiError');
const { toNormalizedUTCDate } = require('../utils/calculateExpiry');
const { checkInMember, getTodayAttendance } = require('../services/attendanceService');

/**
 * POST /api/attendance/check-in
 */
const handleCheckIn = async (req, res, next) => {
  try {
    const result = await checkInMember({
      memberId: req.body.memberId,
      staffId: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: `Check-in recorded successfully${
        result.pointsAwarded > 0 ? ` (+${result.pointsAwarded} loyalty points awarded)` : ''
      }`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/attendance
 */
const listAttendance = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.date && req.query.date.trim()) {
      filter.checkInDate = toNormalizedUTCDate(req.query.date.trim());
    }
    if (req.query.memberId) {
      filter.memberId = req.query.memberId;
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

    const [records, total] = await Promise.all([
      Attendance.find(filter)
        .sort({ checkInTime: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: 'memberId',
          select: 'name memberCode phone membershipStatus membershipExpiryDate membershipPlanId',
          populate: { path: 'membershipPlanId', select: 'name' },
        })
        .populate('checkedInBy', 'name role')
        .lean(),
      Attendance.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: 'Attendance records retrieved',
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
 * GET /api/attendance/today
 */
const handleTodayAttendance = async (_req, res, next) => {
  try {
    const data = await getTodayAttendance();

    res.status(200).json({
      success: true,
      message: "Today's attendance retrieved",
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/attendance/:id
 */
const getAttendanceById = async (req, res, next) => {
  try {
    const record = await Attendance.findById(req.params.id)
      .populate('memberId', 'name memberCode phone loyaltyPoints membershipStatus membershipExpiryDate')
      .populate('checkedInBy', 'name email role')
      .lean();

    if (!record) {
      throw ApiError.notFound('Attendance record not found');
    }

    res.status(200).json({
      success: true,
      message: 'Attendance details retrieved',
      data: { record },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  handleCheckIn,
  listAttendance,
  handleTodayAttendance,
  getAttendanceById,
};
