const {
  getGymDateKey,
  toNormalizedUTCDate,
  utcDateToKey,
  addUTCDays,
} = require('./calculateExpiry');
const { env } = require('../config/environment');

const WEEKDAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const normalizeDayName = (day) => String(day || '').trim().toLowerCase();

/**
 * Returns lowercase weekday name for a normalized UTC calendar date.
 */
const getUTCWeekdayName = (utcDate) => {
  return WEEKDAY_NAMES[utcDate.getUTCDay()];
};

/**
 * Checks whether a calendar date is scheduled under the member's attendance schedule.
 */
const isDateScheduled = (utcDate, schedule) => {
  if (!schedule || schedule.enabled === false) {
    return false;
  }
  if (schedule.type === 'daily') {
    return true;
  }
  if (schedule.type === 'custom' && Array.isArray(schedule.days)) {
    const weekday = getUTCWeekdayName(utcDate);
    return schedule.days.some((d) => normalizeDayName(d) === weekday);
  }
  return true;
};

/**
 * Checks whether a normalized UTC date falls within any non-cancelled membership period.
 */
const isDateInActiveMembership = (dateKey, membershipRanges) => {
  return membershipRanges.some((r) => dateKey >= r.startKey && dateKey <= r.endKey);
};

/**
 * Calculates interactive monthly calendar data, monthly statistics, and overall streaks
 * for a member using their attendance schedule and membership history.
 *
 * Streaks are computed strictly over consecutive scheduled eligible days,
 * NOT consecutive calendar days.
 */
const calculateAttendanceCalendar = ({
  year,
  month, // 1-indexed (1..12)
  attendanceRecords = [],
  memberships = [],
  member,
  referenceDate = new Date(),
  timeZone = env.gymTimezone,
}) => {
  const todayKey = getGymDateKey(referenceDate, timeZone);

  // Build non-cancelled membership date ranges
  let membershipRanges = memberships
    .filter((m) => m.status !== 'cancelled' && m.startDate && m.expiryDate)
    .map((m) => ({
      startKey: utcDateToKey(toNormalizedUTCDate(m.startDate, timeZone)),
      endKey: utcDateToKey(toNormalizedUTCDate(m.expiryDate, timeZone)),
      membershipId: m._id ? String(m._id) : undefined,
      planName: m.planNameSnapshot || undefined,
    }));

  // Fallback to member's current membership dates if no membership history records exist
  if (membershipRanges.length === 0 && member?.membershipStartDate && member?.membershipExpiryDate && member?.membershipStatus !== 'cancelled') {
    membershipRanges = [
      {
        startKey: utcDateToKey(toNormalizedUTCDate(member.membershipStartDate, timeZone)),
        endKey: utcDateToKey(toNormalizedUTCDate(member.membershipExpiryDate, timeZone)),
      },
    ];
  }

  // Index attendance by normalized date key
  const attendanceMap = new Map();
  for (const record of attendanceRecords) {
    const key = utcDateToKey(toNormalizedUTCDate(record.checkInDate, timeZone));
    attendanceMap.set(key, record);
  }

  const schedule = member?.attendanceSchedule || { type: 'daily', days: [], enabled: true };

  // Build calendar entries for every day in requested month
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const calendarDates = [];
  const eligibleDates = [];
  const missedDates = [];
  let monthlyAttendanceCount = 0;
  let monthlyEligibleAttendedCount = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    const dateKey = utcDateToKey(utcDate);
    const weekday = getUTCWeekdayName(utcDate);
    const isFuture = dateKey > todayKey;
    const isToday = dateKey === todayKey;
    const activeMembership = isDateInActiveMembership(dateKey, membershipRanges);
    const scheduled = isDateScheduled(utcDate, schedule);
    const attendance = attendanceMap.get(dateKey) || null;
    const attended = Boolean(attendance);

    let status = 'inactive';
    if (attended) {
      status = 'attended';
      monthlyAttendanceCount += 1;
    } else if (isFuture) {
      status = 'future';
    } else if (activeMembership && scheduled) {
      status = 'missed';
      missedDates.push(dateKey);
    } else {
      status = 'inactive';
    }

    const isEligible = !isFuture && activeMembership && scheduled;
    if (isEligible) {
      eligibleDates.push(dateKey);
      if (attended) {
        monthlyEligibleAttendedCount += 1;
      }
    }

    calendarDates.push({
      date: dateKey,
      day,
      weekday,
      status, // 'attended' | 'missed' | 'inactive' | 'future'
      isToday,
      isFuture,
      isScheduled: scheduled,
      hasActiveMembership: activeMembership,
      isEligible,
      attendance: attendance
        ? {
            _id: attendance._id,
            checkInTime: attendance.checkInTime,
            checkInDate: dateKey,
            checkedInBy: attendance.checkedInBy || null,
          }
        : null,
    });
  }

  const eligibleCount = eligibleDates.length;
  const missedCount = missedDates.length;
  const consistencyPercentage =
    eligibleCount === 0
      ? 0
      : Math.min(100, Math.round((monthlyEligibleAttendedCount / eligibleCount) * 1000) / 10);

  // Calculate overall streaks across all eligible scheduled days up to today
  const { currentStreak, longestStreak } = calculateStreaks({
    membershipRanges,
    attendanceMap,
    schedule,
    todayKey,
  });

  return {
    year,
    month,
    timezone: timeZone,
    today: todayKey,
    schedule: {
      type: schedule.type || 'daily',
      days: Array.isArray(schedule.days) ? schedule.days : [],
      enabled: schedule.enabled !== false,
    },
    calendarDates,
    eligibleDates,
    missedDates,
    stats: {
      totalVisits: monthlyAttendanceCount,
      eligibleDays: eligibleCount,
      missedDays: missedCount,
      currentStreak,
      longestStreak,
      consistencyPercentage,
    },
    // Top-level convenience fields matching API specification directly
    monthlyAttendanceCount,
    eligibleAttendanceDays: eligibleCount,
    missedDaysCount: missedCount,
    currentStreak,
    longestStreak,
    consistencyPercentage,
  };
};

/**
 * Computes current and longest streaks across consecutive scheduled eligible days.
 */
const calculateStreaks = ({ membershipRanges, attendanceMap, schedule, todayKey }) => {
  if (!membershipRanges.length || schedule?.enabled === false) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Merge earliest start to latest min(end, today)
  const sortedStarts = membershipRanges.map((r) => r.startKey).sort();
  const sortedEnds = membershipRanges.map((r) => r.endKey).sort();
  const firstKey = sortedStarts[0];
  const lastPossibleKey = sortedEnds[sortedEnds.length - 1];
  const endKey = lastPossibleKey < todayKey ? lastPossibleKey : todayKey;

  if (firstKey > endKey) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let cursor = toNormalizedUTCDate(firstKey);
  const endDate = toNormalizedUTCDate(endKey);

  const scheduledDays = [];
  while (cursor.getTime() <= endDate.getTime()) {
    const key = utcDateToKey(cursor);
    if (isDateInActiveMembership(key, membershipRanges) && isDateScheduled(cursor, schedule)) {
      scheduledDays.push({
        key,
        attended: attendanceMap.has(key),
      });
    }
    cursor = addUTCDays(cursor, 1);
  }

  if (scheduledDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Longest streak across scheduled eligible days
  let longestStreak = 0;
  let running = 0;
  for (const day of scheduledDays) {
    if (day.attended) {
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else {
      running = 0;
    }
  }

  // Current streak counting backwards from most recent scheduled eligible day.
  // If today is scheduled and member hasn't checked in yet today, allow today to stay pending
  // so the ongoing streak doesn't falsely drop to zero before they arrive.
  let currentStreak = 0;
  let idx = scheduledDays.length - 1;
  if (idx >= 0 && scheduledDays[idx].key === todayKey && !scheduledDays[idx].attended) {
    idx -= 1;
  }

  while (idx >= 0 && scheduledDays[idx].attended) {
    currentStreak += 1;
    idx -= 1;
  }

  return { currentStreak, longestStreak };
};

module.exports = {
  WEEKDAY_NAMES,
  normalizeDayName,
  isDateScheduled,
  calculateAttendanceCalendar,
  calculateStreaks,
};
