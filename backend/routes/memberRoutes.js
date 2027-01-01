const express = require('express');
const {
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
} = require('../controllers/memberController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  handleValidationErrors,
  validateObjectIdParam,
} = require('../middleware/validationMiddleware');
const {
  createMemberValidator,
  updateMemberValidator,
  updateScheduleValidator,
  calendarQueryValidator,
} = require('../validators/memberValidator');

const router = express.Router();

router.use(protect);

router.get('/', listMembers);
router.post('/', createMemberValidator, handleValidationErrors, createMember);
router.get('/:id', validateObjectIdParam('id'), getMemberById);
router.put('/:id', validateObjectIdParam('id'), updateMemberValidator, handleValidationErrors, updateMember);
router.delete('/:id', validateObjectIdParam('id'), authorize('admin'), deleteMember);

router.get('/:id/attendance', validateObjectIdParam('id'), getMemberAttendance);
router.get(
  '/:id/attendance/calendar',
  validateObjectIdParam('id'),
  calendarQueryValidator,
  handleValidationErrors,
  getMemberAttendanceCalendar
);
router.put(
  '/:id/attendance-schedule',
  validateObjectIdParam('id'),
  authorize('admin'),
  updateScheduleValidator,
  handleValidationErrors,
  updateAttendanceSchedule
);
router.get('/:id/loyalty', validateObjectIdParam('id'), getMemberLoyalty);
router.get('/:id/referrals', validateObjectIdParam('id'), getMemberReferralInfo);

module.exports = router;
