/**
 * Formats currency in Indian Rupees (INR).
 */
export const formatCurrency = (amount) => {
  const value = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
};

/**
 * Formats numbers with locale separators.
 */
export const formatNumber = (num) => {
  return new Intl.NumberFormat('en-IN').format(Number(num || 0));
};

/**
 * Returns display metadata for membership statuses.
 */
export const getStatusBadge = (status) => {
  switch (status) {
    case 'active':
      return { label: 'Active', className: 'badge badge-active' };
    case 'expiring_soon':
      return { label: 'Expiring Soon', className: 'badge badge-expiring' };
    case 'expired':
      return { label: 'Expired', className: 'badge badge-expired' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'badge badge-cancelled' };
    case 'rewarded':
      return { label: 'Rewarded', className: 'badge badge-active' };
    case 'pending':
      return { label: 'Pending', className: 'badge badge-expiring' };
    default:
      return { label: status || 'Unknown', className: 'badge badge-neutral' };
  }
};

/**
 * Returns display label for loyalty transaction types.
 */
export const getLoyaltyTypeLabel = (type) => {
  switch (type) {
    case 'visit':
      return { label: 'Visit', className: 'badge badge-active' };
    case 'renewal':
      return { label: 'Renewal', className: 'badge badge-info' };
    case 'referral':
      return { label: 'Referral', className: 'badge bg-purple-100 text-purple-800' };
    case 'adjustment':
      return { label: 'Adjustment', className: 'badge badge-expiring' };
    default:
      return { label: type || 'Other', className: 'badge badge-neutral' };
  }
};

/**
 * Formats attendance schedule object into readable summary string.
 */
export const formatSchedule = (schedule) => {
  if (!schedule || schedule.enabled === false) return 'Paused';
  if (schedule.type === 'daily') return 'Daily';
  if (schedule.type === 'custom' && Array.isArray(schedule.days) && schedule.days.length > 0) {
    return schedule.days.map((d) => d.slice(0, 3).charAt(0).toUpperCase() + d.slice(1, 3)).join(', ');
  }
  return 'Daily';
};

/**
 * Safely extracts an API error message from Axios error responses.
 */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.errors?.[0]?.message ||
    error?.message ||
    fallback
  );
};

/**
 * Returns initials for user avatars.
 */
export const getInitials = (name = '') => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('') || 'FT';
};
