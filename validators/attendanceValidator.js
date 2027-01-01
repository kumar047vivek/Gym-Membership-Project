const { body, query } = require('express-validator');
const mongoose = require('mongoose');

const checkInValidator = [
  body('memberId')
    .notEmpty()
    .withMessage('Member ID is required')
    .custom((v) => mongoose.Types.ObjectId.isValid(v))
    .withMessage('Invalid member ID'),
];

const attendanceListQueryValidator = [
  query('date')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('Date filter must be a valid date (YYYY-MM-DD)'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];

module.exports = {
  checkInValidator,
  attendanceListQueryValidator,
};
