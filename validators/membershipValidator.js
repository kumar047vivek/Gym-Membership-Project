const { body } = require('express-validator');
const mongoose = require('mongoose');

const createPlanValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Plan name is required')
    .isLength({ max: 80 })
    .withMessage('Plan name cannot exceed 80 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 400 })
    .withMessage('Description cannot exceed 400 characters'),
  body('durationDays')
    .notEmpty()
    .withMessage('Duration in days is required')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer'),
  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be greater than or equal to zero'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
];

const updatePlanValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Plan name cannot be empty')
    .isLength({ max: 80 })
    .withMessage('Plan name cannot exceed 80 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 400 })
    .withMessage('Description cannot exceed 400 characters'),
  body('durationDays')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be greater than or equal to zero'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
];

const assignMembershipValidator = [
  body('memberId')
    .notEmpty()
    .withMessage('Member ID is required')
    .custom((v) => mongoose.Types.ObjectId.isValid(v))
    .withMessage('Invalid member ID'),
  body('planId')
    .notEmpty()
    .withMessage('Membership plan ID is required')
    .custom((v) => mongoose.Types.ObjectId.isValid(v))
    .withMessage('Invalid plan ID'),
  body('startDate')
    .notEmpty()
    .withMessage('Start date is required')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
];

const renewMembershipValidator = [
  body('planId')
    .notEmpty()
    .withMessage('Renewal plan ID is required')
    .custom((v) => mongoose.Types.ObjectId.isValid(v))
    .withMessage('Invalid plan ID'),
  body('renewalDate')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('Renewal date must be a valid date'),
];

module.exports = {
  createPlanValidator,
  updatePlanValidator,
  assignMembershipValidator,
  renewMembershipValidator,
};
