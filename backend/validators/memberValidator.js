const { body, query } = require('express-validator');
const mongoose = require('mongoose');
const { WEEKDAY_NAMES } = require('../utils/calculateAttendanceStats');

const isValidObjectId = (value) => {
  if (!value) return true;
  return mongoose.Types.ObjectId.isValid(value);
};

const isValidSchedule = (value) => {
  if (!value || typeof value !== 'object') return false;
  if (!['daily', 'custom'].includes(value.type)) {
    throw new Error('Schedule type must be daily or custom');
  }
  if (value.type === 'custom') {
    if (!Array.isArray(value.days) || value.days.length === 0) {
      throw new Error('Select at least one weekday for a custom schedule');
    }
    const invalid = value.days.some((d) => !WEEKDAY_NAMES.includes(String(d).toLowerCase()));
    if (invalid) {
      throw new Error('Schedule days must be valid weekday names (monday-sunday)');
    }
  }
  return true;
};

const createMemberValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 120 })
    .withMessage('Full name cannot exceed 120 characters'),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^[+\d][\d\s-]{6,18}$/)
    .withMessage('Please enter a valid phone number'),
  body('email')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address'),
  body('gender')
    .optional()
    .isIn(['', 'male', 'female', 'other', 'prefer_not_to_say'])
    .withMessage('Invalid gender selection'),
  body('dateOfBirth')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('Date of birth must be a valid date'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Address cannot exceed 300 characters'),
  body('emergencyContact')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[+\d][\d\s-]{6,18}$/)
    .withMessage('Please enter a valid emergency contact number'),
  body('membershipPlanId')
    .notEmpty()
    .withMessage('Membership plan is required')
    .custom((v) => mongoose.Types.ObjectId.isValid(v))
    .withMessage('Invalid membership plan ID'),
  body('membershipStartDate')
    .notEmpty()
    .withMessage('Membership start date is required')
    .isISO8601()
    .withMessage('Membership start date must be a valid date'),
  body('attendanceSchedule')
    .optional()
    .custom(isValidSchedule),
  body('referredBy')
    .optional({ checkFalsy: true })
    .custom(isValidObjectId)
    .withMessage('Invalid referrer member ID'),
];

const updateMemberValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Full name cannot be empty')
    .isLength({ max: 120 })
    .withMessage('Full name cannot exceed 120 characters'),
  body('phone')
    .optional()
    .trim()
    .matches(/^[+\d][\d\s-]{6,18}$/)
    .withMessage('Please enter a valid phone number'),
  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address'),
  body('gender')
    .optional()
    .isIn(['', 'male', 'female', 'other', 'prefer_not_to_say'])
    .withMessage('Invalid gender selection'),
  body('dateOfBirth')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('Date of birth must be a valid date'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Address cannot exceed 300 characters'),
  body('emergencyContact')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[+\d][\d\s-]{6,18}$/)
    .withMessage('Please enter a valid emergency contact number'),
];

const updateScheduleValidator = [
  body('type')
    .notEmpty()
    .withMessage('Schedule type is required')
    .isIn(['daily', 'custom'])
    .withMessage('Schedule type must be daily or custom'),
  body('days')
    .optional()
    .isArray()
    .withMessage('Days must be an array of weekdays')
    .custom((days, { req }) => {
      if (req.body.type === 'custom') {
        if (!days || days.length === 0) {
          throw new Error('Select at least one weekday for a custom schedule');
        }
        const invalid = days.some((d) => !WEEKDAY_NAMES.includes(String(d).toLowerCase()));
        if (invalid) {
          throw new Error('Days must contain valid weekday names (monday-sunday)');
        }
      }
      return true;
    }),
  body('enabled')
    .optional()
    .isBoolean()
    .withMessage('enabled must be a boolean'),
];

const calendarQueryValidator = [
  query('month')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be an integer between 1 and 12'),
  query('year')
    .optional()
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year must be an integer between 2000 and 2100'),
];

module.exports = {
  createMemberValidator,
  updateMemberValidator,
  updateScheduleValidator,
  calendarQueryValidator,
};
