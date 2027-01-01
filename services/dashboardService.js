const Member = require('../models/Member');
const Membership = require('../models/Membership');
const Attendance = require('../models/Attendance');
const LoyaltyTransaction = require('../models/LoyaltyTransaction');
const Referral = require('../models/Referral');
const {
  getGymDateKey,
  toNormalizedUTCDate,
  addUTCDays,
  utcDateToKey,
  deriveMembershipStatus,
  getRemainingDays,
  EXPIRING_SOON_THRESHOLD_DAYS,
} = require('../utils/calculateExpiry');

/**
 * Computes main dashboard KPI stats and membership overview breakdown from live MongoDB data.
 */
const getDashboardOverview = async () => {
  const todayKey = getGymDateKey(new Date());
  const todayDate = toNormalizedUTCDate(todayKey);
  const expiringCutoff = addUTCDays(todayDate, EXPIRING_SOON_THRESHOLD_DAYS);

  const [
    totalMembers,
    strictlyActiveMembers,
    expiringSoonMembers,
    expiredMembers,
    cancelledMembers,
    todayCheckIns,
    loyaltyAgg,
  ] = await Promise.all([
    Member.countDocuments({}),
    Member.countDocuments({
      membershipStatus: { $ne: 'cancelled' },
      membershipExpiryDate: { $gt: expiringCutoff },
    }),
    Member.countDocuments({
      membershipStatus: { $ne: 'cancelled' },
      membershipExpiryDate: { $gte: todayDate, $lte: expiringCutoff },
    }),
    Member.countDocuments({
      membershipStatus: { $ne: 'cancelled' },
      membershipExpiryDate: { $lt: todayDate },
    }),
    Member.countDocuments({ membershipStatus: 'cancelled' }),
    Attendance.countDocuments({ checkInDate: todayDate }),
    LoyaltyTransaction.aggregate([
      { $match: { points: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$points' } } },
    ]),
  ]);

  const activeMembers = strictlyActiveMembers + expiringSoonMembers;
  const totalLoyaltyPointsIssued = loyaltyAgg[0]?.total || 0;

  return {
    totalMembers,
    activeMembers,
    strictlyActiveMembers,
    expiredMembers,
    expiringSoonMembers,
    cancelledMembers,
    todayCheckIns,
    totalLoyaltyPointsIssued,
    membershipOverview: [
      { name: 'Active', value: strictlyActiveMembers, status: 'active' },
      { name: 'Expiring Soon', value: expiringSoonMembers, status: 'expiring_soon' },
      { name: 'Expired', value: expiredMembers, status: 'expired' },
    ],
  };
};

/**
 * Returns daily attendance counts for the last 7 days (including today).
 */
const getDashboardAttendanceChart = async () => {
  const todayKey = getGymDateKey(new Date());
  const todayDate = toNormalizedUTCDate(todayKey);
  const startDate = addUTCDays(todayDate, -6);

  const agg = await Attendance.aggregate([
    {
      $match: {
        checkInDate: { $gte: startDate, $lte: todayDate },
      },
    },
    {
      $group: {
        _id: '$checkInDate',
        count: { $sum: 1 },
      },
    },
  ]);

  const countMap = new Map();
  for (const row of agg) {
    countMap.set(utcDateToKey(row._id), row.count);
  }

  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = addUTCDays(todayDate, -i);
    const key = utcDateToKey(d);
    const dayLabel = weekdayLabels[d.getUTCDay()];
    const shortDate = `${monthLabels[d.getUTCMonth()]} ${d.getUTCDate()}`;
    days.push({
      date: key,
      day: dayLabel,
      label: `${dayLabel} ${d.getUTCDate()}`,
      shortDate,
      checkIns: countMap.get(key) || 0,
    });
  }

  return days;
};

/**
 * Returns the 5 most recently registered members.
 */
const getRecentMembers = async (limit = 5) => {
  const members = await Member.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('membershipPlanId', 'name durationDays price')
    .lean();

  return members.map((m) => ({
    ...m,
    membershipStatus: deriveMembershipStatus(m.membershipExpiryDate, m.membershipStatus),
    remainingDays: getRemainingDays(m.membershipExpiryDate),
  }));
};

/**
 * Returns memberships expiring within the next 7 days.
 */
const getDashboardExpiringMemberships = async (limit = 10) => {
  const todayDate = toNormalizedUTCDate(getGymDateKey(new Date()));
  const cutoff = addUTCDays(todayDate, EXPIRING_SOON_THRESHOLD_DAYS);

  const members = await Member.find({
    membershipStatus: { $ne: 'cancelled' },
    membershipExpiryDate: { $gte: todayDate, $lte: cutoff },
  })
    .sort({ membershipExpiryDate: 1 })
    .limit(limit)
    .populate('membershipPlanId', 'name durationDays price')
    .lean();

  return members.map((m) => ({
    ...m,
    membershipStatus: deriveMembershipStatus(m.membershipExpiryDate, m.membershipStatus),
    remainingDays: getRemainingDays(m.membershipExpiryDate),
  }));
};

/**
 * Builds a unified recent activity feed across registrations, renewals, check-ins,
 * loyalty awards, and referral rewards.
 */
const getRecentActivities = async (limit = 12) => {
  const [recentMembers, recentRenewals, recentAttendance, recentLoyalty, recentReferrals] =
    await Promise.all([
      Member.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name memberCode createdAt')
        .lean(),
      Membership.find({ transactionType: 'renewal' })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('memberId', 'name memberCode')
        .select('planNameSnapshot price createdAt memberId')
        .lean(),
      Attendance.find({})
        .sort({ checkInTime: -1 })
        .limit(5)
        .populate('memberId', 'name memberCode')
        .select('checkInTime memberId')
        .lean(),
      LoyaltyTransaction.find({ type: { $in: ['adjustment', 'renewal', 'referral'] } })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('memberId', 'name memberCode')
        .select('points type description createdAt memberId')
        .lean(),
      Referral.find({ status: 'rewarded' })
        .sort({ rewardedAt: -1 })
        .limit(5)
        .populate('referrerId', 'name')
        .populate('referredMemberId', 'name')
        .select('referrerId referredMemberId rewardPoints rewardedAt createdAt')
        .lean(),
    ]);

  const activities = [];

  for (const m of recentMembers) {
    activities.push({
      id: `member-${m._id}`,
      type: 'registration',
      title: 'New member registered',
      description: `${m.name} (${m.memberCode}) joined FitTrack`,
      timestamp: m.createdAt,
    });
  }

  for (const r of recentRenewals) {
    activities.push({
      id: `renewal-${r._id}`,
      type: 'renewal',
      title: 'Membership renewed',
      description: `${r.memberId?.name || 'Member'} renewed ${r.planNameSnapshot} plan`,
      timestamp: r.createdAt,
    });
  }

  for (const a of recentAttendance) {
    activities.push({
      id: `attendance-${a._id}`,
      type: 'check_in',
      title: 'Attendance check-in',
      description: `${a.memberId?.name || 'Member'} checked in`,
      timestamp: a.checkInTime,
    });
  }

  for (const l of recentLoyalty) {
    activities.push({
      id: `loyalty-${l._id}`,
      type: 'loyalty',
      title: `Loyalty points ${l.points > 0 ? 'awarded' : 'adjusted'}`,
      description: `${l.memberId?.name || 'Member'}: ${l.points > 0 ? '+' : ''}${l.points} pts — ${l.description}`,
      timestamp: l.createdAt,
    });
  }

  for (const ref of recentReferrals) {
    activities.push({
      id: `referral-${ref._id}`,
      type: 'referral',
      title: 'Referral reward issued',
      description: `${ref.referrerId?.name || 'Member'} earned +${ref.rewardPoints} pts for referring ${ref.referredMemberId?.name || 'a member'}`,
      timestamp: ref.rewardedAt || ref.createdAt,
    });
  }

  return activities
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
};

module.exports = {
  getDashboardOverview,
  getDashboardAttendanceChart,
  getRecentMembers,
  getDashboardExpiringMemberships,
  getRecentActivities,
};
