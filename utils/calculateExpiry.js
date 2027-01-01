const { addDays, differenceInCalendarDays, format } = require('date-fns');
const { env } = require('../config/environment');

const EXPIRING_SOON_THRESHOLD_DAYS = 7;

/**
 * Returns the YYYY-MM-DD date string for a given Date in the gym's configured timezone.
 */
const getGymDateKey = (date = new Date(), timeZone = env.gymTimezone) => {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Invalid date provided to getGymDateKey');
  }

  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const parts = formatter.formatToParts(d);
  const year = parts.find((p) => p.type === 'year').value;
  const month = parts.find((p) => p.type === 'month').value;
  const day = parts.find((p) => p.type === 'day').value;
  return `${year}-${month}-${day}`;
};

/**
 * Converts a YYYY-MM-DD string or Date into a normalized UTC midnight Date
 * representing that gym-local calendar date.
 */
const toNormalizedUTCDate = (input, timeZone = env.gymTimezone) => {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    const [year, month, day] = input.trim().split('-').map(Number);
    const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    if (
      Number.isNaN(utcDate.getTime()) ||
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      throw new Error(`Invalid calendar date: ${input}`);
    }
    return utcDate;
  }

  const key = getGymDateKey(input, timeZone);
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
};

/**
 * Formats a normalized UTC calendar Date to YYYY-MM-DD.
 */
const utcDateToKey = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/**
 * Calculates calendar-day difference (dateA - dateB) using UTC midnight dates.
 */
const utcCalendarDiffDays = (dateA, dateB) => {
  const a = new Date(Date.UTC(dateA.getUTCFullYear(), dateA.getUTCMonth(), dateA.getUTCDate()));
  const b = new Date(Date.UTC(dateB.getUTCFullYear(), dateB.getUTCMonth(), dateB.getUTCDate()));
  return Math.round((a.getTime() - b.getTime()) / (24 * 60 * 60 * 1000));
};

/**
 * Adds calendar days to a normalized UTC Date safely without DST/timezone drift.
 */
const addUTCDays = (date, days) => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + Number(days));
  return d;
};

/**
 * Given a start date and duration in days, calculates the inclusive expiry date.
 * Example: start = 2027-01-01, durationDays = 30 => expiry = 2027-01-30 (30 active days).
 */
const calculateExpiryDate = (startDateInput, durationDays, timeZone = env.gymTimezone) => {
  const duration = Number(durationDays);
  if (!Number.isInteger(duration) || duration <= 0) {
    throw new Error('Plan duration must be a positive integer');
  }
  const start = toNormalizedUTCDate(startDateInput, timeZone);
  return addUTCDays(start, duration - 1);
};

/**
 * Derives the current membership status from expiry date and cancellation state.
 * Never relies solely on a manually maintained status field.
 */
const deriveMembershipStatus = (expiryDate, baseStatus = 'active', referenceDate = new Date(), timeZone = env.gymTimezone) => {
  if (baseStatus === 'cancelled') {
    return 'cancelled';
  }
  if (!expiryDate) {
    return 'expired';
  }

  const today = toNormalizedUTCDate(referenceDate, timeZone);
  const expiry = toNormalizedUTCDate(expiryDate, timeZone);
  const remainingDays = utcCalendarDiffDays(expiry, today);

  if (remainingDays < 0) {
    return 'expired';
  }
  if (remainingDays <= EXPIRING_SOON_THRESHOLD_DAYS) {
    return 'expiring_soon';
  }
  return 'active';
};

/**
 * Returns remaining days (>= 0 if active/expiring_soon, negative if expired).
 */
const getRemainingDays = (expiryDate, referenceDate = new Date(), timeZone = env.gymTimezone) => {
  if (!expiryDate) return -1;
  const today = toNormalizedUTCDate(referenceDate, timeZone);
  const expiry = toNormalizedUTCDate(expiryDate, timeZone);
  return utcCalendarDiffDays(expiry, today);
};

/**
 * Returns true if the membership is currently usable for check-in (active or expiring_soon).
 */
const isMembershipCurrentlyActive = (expiryDate, baseStatus = 'active', referenceDate = new Date(), timeZone = env.gymTimezone) => {
  const status = deriveMembershipStatus(expiryDate, baseStatus, referenceDate, timeZone);
  return status === 'active' || status === 'expiring_soon';
};

module.exports = {
  EXPIRING_SOON_THRESHOLD_DAYS,
  getGymDateKey,
  toNormalizedUTCDate,
  utcDateToKey,
  utcCalendarDiffDays,
  addUTCDays,
  calculateExpiryDate,
  deriveMembershipStatus,
  getRemainingDays,
  isMembershipCurrentlyActive,
  addDays,
  differenceInCalendarDays,
  format,
};
