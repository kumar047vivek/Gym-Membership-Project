const express = require('express');
const { body } = require('express-validator');
const mongoose = require('mongoose');
const {
  handleGetSettings,
  handleUpdateSettings,
  handleAdjustPoints,
  handleListTransactions,
  handleMemberLoyaltyHistory,
} = require('../controllers/loyaltyController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  handleValidationErrors,
  validateObjectIdParam,
} = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(protect);

router.get('/settings', handleGetSettings);
router.put(
  '/settings',
  authorize('admin'),
  [
    body('visitPoints')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Visit points must be a non-negative integer'),
    body('renewalPoints')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Renewal points must be a non-negative integer'),
    body('referralPoints')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Referral points must be a non-negative integer'),
  ],
  handleValidationErrors,
  handleUpdateSettings
);

router.post(
  '/adjust',
  authorize('admin'),
  [
    body('memberId')
      .notEmpty()
      .withMessage('Member ID is required')
      .custom((v) => mongoose.Types.ObjectId.isValid(v))
      .withMessage('Invalid member ID'),
    body('points')
      .notEmpty()
      .withMessage('Points amount is required')
      .isInt()
      .withMessage('Points must be an integer')
      .custom((v) => Number(v) !== 0)
      .withMessage('Points cannot be zero'),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('Reason/description is required')
      .isLength({ max: 300 })
      .withMessage('Description cannot exceed 300 characters'),
    body('idempotencyKey').optional().isString().trim(),
  ],
  handleValidationErrors,
  handleAdjustPoints
);

router.get('/transactions', handleListTransactions);
router.get('/member/:memberId', validateObjectIdParam('memberId'), handleMemberLoyaltyHistory);

module.exports = router;
