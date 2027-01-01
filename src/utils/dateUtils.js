import { format, isValid, parseISO } from 'date-fns';

/**
 * Formats a date string or Date into a readable calendar date (e.g., "01 Jan 2027").
 * Handles ISO UTC midnight dates safely without shifting a day across local timezones.
 */
export const formatDate = (value, pattern = 'dd MMM yyyy') => {
  if (!value) return '—';
  try {
    if (typeof value === 'string') {
      const dateOnly = value.slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
        const parsed = parseISO(dateOnly);
        return isValid(parsed) ? format(parsed, pattern) : '—';
      }
      const d = parseISO(value);
      return isValid(d) ? format(d, pattern) : '—';
    }
    const d = value instanceof Date ? value : new Date(value);
    return isValid(d) ? format(d, pattern) : '—';
  } catch {
    return '—';
  }
};

/**
 * Formats a date-time timestamp (e.g., "01 Jan 2027, 07:45 AM").
 */
export const formatDateTime = (value) => {
  if (!value) return '—';
  try {
    const d = typeof value === 'string' ? parseISO(value) : new Date(value);
    return isValid(d) ? format(d, 'dd MMM yyyy, hh:mm a') : '—';
  } catch {
    return '—';
  }
};

/**
 * Formats time only (e.g., "07:45 AM").
 */
export const formatTime = (value) => {
  if (!value) return '—';
  try {
    const d = typeof value === 'string' ? parseISO(value) : new Date(value);
    return isValid(d) ? format(d, 'hh:mm a') : '—';
  } catch {
    return '—';
  }
};

/**
 * Returns today's date as YYYY-MM-DD for HTML date inputs.
 */
export const getTodayInputDate = () => {
  return format(new Date(), 'yyyy-MM-dd');
};

/**
 * Formats a Date or ISO string to YYYY-MM-DD for HTML date inputs.
 */
export const toInputDate = (value) => {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const d = new Date(value);
  return isValid(d) ? format(d, 'yyyy-MM-dd') : '';
};

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_OPTIONS = [
  { key: 'monday', label: 'Mon', full: 'Monday' },
  { key: 'tuesday', label: 'Tue', full: 'Tuesday' },
  { key: 'wednesday', label: 'Wed', full: 'Wednesday' },
  { key: 'thursday', label: 'Thu', full: 'Thursday' },
  { key: 'friday', label: 'Fri', full: 'Friday' },
  { key: 'saturday', label: 'Sat', full: 'Saturday' },
  { key: 'sunday', label: 'Sun', full: 'Sunday' },
];
