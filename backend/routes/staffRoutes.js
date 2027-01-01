const express = require('express');
const { body } = require('express-validator');
const {
  listStaff,
  createStaff,
  getStaffById,
  updateStaff,
  updateStaffStatus,
} = require('../controllers/staffController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  handleValidationErrors,
  validateObjectIdParam,
} = require('../middleware/validationMiddleware');
const { createStaffValidator, updateStaffValidator } = require('../validators/authValidator');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', listStaff);
router.post('/', createStaffValidator, handleValidationErrors, createStaff);
router.get('/:id', validateObjectIdParam('id'), getStaffById);
router.put('/:id', validateObjectIdParam('id'), updateStaffValidator, handleValidationErrors, updateStaff);
router.patch(
  '/:id/status',
  validateObjectIdParam('id'),
  [body('isActive').optional().isBoolean().withMessage('isActive must be a boolean')],
  handleValidationErrors,
  updateStaffStatus
);

module.exports = router;
