const express = require('express');
const {
  handleOverview,
  handleAttendance,
  handleRecentMembers,
  handleExpiringMemberships,
  handleRecentActivities,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/overview', handleOverview);
router.get('/attendance', handleAttendance);
router.get('/recent-members', handleRecentMembers);
router.get('/expiring-memberships', handleExpiringMemberships);
router.get('/recent-activities', handleRecentActivities);

module.exports = router;
