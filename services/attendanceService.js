const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const Membership = require('../models/Membership');
const ApiError = require('../utils/ApiError');
const {
  getGymDateKey,
  toNormalizedUTCDate,
  deriveMembershipStatus,
  isMembershipCurrentlyActive,
} = require('../utils/calculateExpiry');
const { calculateAttendanceCalendar } = require('../utils/calculateAttendanceStats');
const { getLoyaltySettings, recordLoyaltyTransaction } = require('./loyaltyService');
const { runWithTransaction } = require('../utils/transaction');

/**
 * Records a member's daily check-in in the gym's configured timezone.
 * - Rejects expired/cancelled members with clear renewal message.
 * - Rejects duplicate check-ins on the same gym-local calendar day.
 * - Awards configured visit loyalty points (default +10) atomically and idempotently.
 */
const checkInMember = async ({ memberId, staffId, checkInTime = new Date() }) => {
  return runWithTransaction(async (session) => {
    const member = await Member.findById(memberId)
      .populate('membershipPlanId', 'name')
      .session(session || null);

    if (!member) {
      throw ApiError.notFound('Member not found');
    }

    const derivedStatus = deriveMembershipStatus(
      member.membershipExpiryDate,
      member.membershipStatus
    );

    if (!isMembershipCurrentlyActive(member.membershipExpiryDate, member.membershipStatus)) {
      if (derivedStatus === 'cancelled') {
        throw ApiError.badRequest(
          'This member’s membership is cancelled. Please assign a new membership plan before checking in.'
        );
      }
      throw ApiError.badRequest(
        'This member’s membership has expired. Please renew the membership first before recording attendance.'
      );
    }

    const dateKey = getGymDateKey(checkInTime);
    const normalizedDate = toNormalizedUTCDate(dateKey);

    // Check duplicate before insert for a clean 409 error
    const existing = await Attendance.findOne({
      memberId: member._id,
      checkInDate: normalizedDate,
    }).session(session || null);

    if (existing) {
      throw ApiError.conflict(`${member.name} has already checked in today (${dateKey}).`);
    }

    let attendance;
    try {
      const docs = await Attendance.create(
        [
          {
            memberId: member._id,
            checkInDate: normalizedDate,
            checkInTime,
            checkedInBy: staffId,
          },
        ],
        session ? { session } : undefined
      );
      attendance = docs[0];
    } catch (err) {
      if (err.code === 11000) {
        throw ApiError.conflict(`${member.name} has already checked in today (${dateKey}).`);
      }
      throw err;
    }

    const settings = await getLoyaltySettings(session);
    const visitPoints = settings.visitPoints;

    let loyaltyResult = null;
    try {
      if (visitPoints > 0) {
        loyaltyResult = await recordLoyaltyTransaction({
          memberId: member._id,
          points: visitPoints,
          type: 'visit',
          description: `Daily gym visit check-in (${dateKey})`,
          referenceId: attendance._id,
          idempotencyKey: `visit:${member._id}:${dateKey}`,
          createdBy: staffId,
          session,
        });
      }
    } catch (err) {
      // If running without replica-set transaction, roll back attendance record on loyalty failure
      if (!session) {
        await Attendance.findByIdAndDelete(attendance._id);
      }
      throw err;
    }

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('memberId', 'name memberCode phone loyaltyPoints membershipExpiryDate membershipStatus')
      .populate('checkedInBy', 'name email role')
      .session(session || null);

    return {
      attendance: populatedAttendance,
      pointsAwarded: loyaltyResult ? visitPoints : 0,
      loyaltyPoints: loyaltyResult ? loyaltyResult.loyaltyPoints : member.loyaltyPoints,
    };
  });
};

/**
 * Retrieves monthly interactive attendance calendar data and streaks for a member.
 */
const getMemberCalendar = async ({ memberId, month, year }) => {
  const member = await Member.findById(memberId)
    .select('name memberCode attendanceSchedule membershipStartDate membershipExpiryDate membershipStatus')
    .lean();

  if (!member) {
    throw ApiError.notFound('Member not found');
  }

  const todayKey = getGymDateKey(new Date());
  const [defaultYear, defaultMonth] = todayKey.split('-').map(Number);

  const targetYear = year ? parseInt(year, 10) : defaultYear;
  const targetMonth = month ? parseInt(month, 10) : defaultMonth;

  const [attendanceRecords, memberships] = await Promise.all([
    // Fetch member attendance dates only (lightweight projection)
    Attendance.find({ memberId })
      .select('checkInDate checkInTime checkedInBy')
      .populate('checkedInBy', 'name')
      .sort({ checkInDate: 1 })
      .lean(),
    Membership.find({ memberId, status: { $ne: 'cancelled' } })
      .select('startDate expiryDate status planNameSnapshot')
      .sort({ startDate: 1 })
      .lean(),
  ]);

  return calculateAttendanceCalendar({
    year: targetYear,
    month: targetMonth,
    attendanceRecords,
    memberships,
    member,
  });
};

/**
 * Lists today's attendance records in the gym's configured timezone.
 */
const getTodayAttendance = async () => {
  const todayKey = getGymDateKey(new Date());
  const todayDate = toNormalizedUTCDate(todayKey);

  const records = await Attendance.find({ checkInDate: todayDate })
    .sort({ checkInTime: -1 })
    .populate({
      path: 'memberId',
      select: 'name memberCode phone loyaltyPoints membershipExpiryDate membershipStatus membershipPlanId',
      populate: { path: 'membershipPlanId', select: 'name' },
    })
    .populate('checkedInBy', 'name email role')
    .lean();

  return {
    date: todayKey,
    count: records.length,
    records,
  };
};

module.exports = {
  checkInMember,
  getMemberCalendar,
  getTodayAttendance,
};
