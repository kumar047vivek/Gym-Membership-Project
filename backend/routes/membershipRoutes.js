const express = require('express');
const { body } = require('express-validator');
const {
  listPlans,
  createPlan,
  getPlanById,
  updatePlan,
  togglePlanStatus,
  listMemberships,
  handleAssignMembership,
  handleRenewMembership,
  handleExpiringMemberships,
  handleExpiredMemberships,
} = require('../controllers/membershipController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  handleValidationErrors,
  validateObjectIdParam,
} = require('../middleware/validationMiddleware');
const {
  createPlanValidator,
  updatePlanValidator,
  assignMembershipValidator,
  renewMembershipValidator,
} = require('../validators/membershipValidator');

const plansRouter = express.Router();
plansRouter.use(protect);
plansRouter.get('/', listPlans);
plansRouter.post('/', authorize('admin'), createPlanValidator, handleValidationErrors, createPlan);
plansRouter.get('/:id', validateObjectIdParam('id'), getPlanById);
plansRouter.put('/:id', validateObjectIdParam('id'), authorize('admin'), updatePlanValidator, handleValidationErrors, updatePlan);
plansRouter.patch(
  '/:id/status',
  validateObjectIdParam('id'),
  authorize('admin'),
  [body('isActive').optional().isBoolean().withMessage('isActive must be a boolean')],
  handleValidationErrors,
  togglePlanStatus
);

const membershipsRouter = express.Router();
membershipsRouter.use(protect);
membershipsRouter.get('/', listMemberships);
membershipsRouter.get('/expiring', handleExpiringMemberships);
membershipsRouter.get('/expired', handleExpiredMemberships);
membershipsRouter.post('/assign', assignMembershipValidator, handleValidationErrors, handleAssignMembership);
membershipsRouter.post(
  '/:id/renew',
  validateObjectIdParam('id'),
  renewMembershipValidator,
  handleValidationErrors,
  handleRenewMembership
);

module.exports = { plansRouter, membershipsRouter };
