const express = require('express');
const { body } = require('express-validator');
const mongoose = require('mongoose');
const {
  handleCreateReferral,
  listReferrals,
  getReferralById,
} = require('../controllers/referralController');
const { protect } = require('../middleware/authMiddleware');
const {
  handleValidationErrors,
  validateObjectIdParam,
} = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('referrerId')
      .notEmpty()
      .withMessage('Referrer member ID is required')
      .custom((v) => mongoose.Types.ObjectId.isValid(v))
      .withMessage('Invalid referrer member ID'),
    body('referredMemberId')
      .notEmpty()
      .withMessage('Referred member ID is required')
      .custom((v) => mongoose.Types.ObjectId.isValid(v))
      .withMessage('Invalid referred member ID'),
  ],
  handleValidationErrors,
  handleCreateReferral
);

router.get('/', listReferrals);
router.get('/:id', validateObjectIdParam('id'), getReferralById);

module.exports = router;
