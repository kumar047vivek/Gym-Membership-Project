const {
  getDashboardOverview,
  getDashboardAttendanceChart,
  getRecentMembers,
  getDashboardExpiringMemberships,
  getRecentActivities,
} = require('../services/dashboardService');

/**
 * GET /api/dashboard/overview
 */
const handleOverview = async (_req, res, next) => {
  try {
    const data = await getDashboardOverview();
    res.status(200).json({
      success: true,
      message: 'Dashboard overview retrieved',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/attendance
 */
const handleAttendance = async (_req, res, next) => {
  try {
    const days = await getDashboardAttendanceChart();
    res.status(200).json({
      success: true,
      message: 'Dashboard attendance chart data retrieved',
      data: { days },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/recent-members
 */
const handleRecentMembers = async (_req, res, next) => {
  try {
    const members = await getRecentMembers(5);
    res.status(200).json({
      success: true,
      message: 'Recent members retrieved',
      data: { members },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/expiring-memberships
 */
const handleExpiringMemberships = async (_req, res, next) => {
  try {
    const members = await getDashboardExpiringMemberships(10);
    res.status(200).json({
      success: true,
      message: 'Expiring memberships retrieved',
      data: { members },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/recent-activities
 */
const handleRecentActivities = async (_req, res, next) => {
  try {
    const activities = await getRecentActivities(12);
    res.status(200).json({
      success: true,
      message: 'Recent activities retrieved',
      data: { activities },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  handleOverview,
  handleAttendance,
  handleRecentMembers,
  handleExpiringMemberships,
  handleRecentActivities,
};
