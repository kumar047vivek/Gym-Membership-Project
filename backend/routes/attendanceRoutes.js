const express = require('express');
const {
  handleCheckIn,
  listAttendance,
  handleTodayAttendance,
  getAttendanceById,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const {
  handleValidationErrors,
  validateObjectIdParam,
} = require('../middleware/validationMiddleware');
const {
  checkInValidator,
  attendanceListQueryValidator,
} = require('../validators/attendanceValidator');

const router = express.Router();

router.use(protect);

router.post('/check-in', checkInValidator, handleValidationErrors, handleCheckIn);
router.get('/today', handleTodayAttendance);
router.get('/', attendanceListQueryValidator, handleValidationErrors, listAttendance);
router.get('/:id', validateObjectIdParam('id'), getAttendanceById);

module.exports = router;
