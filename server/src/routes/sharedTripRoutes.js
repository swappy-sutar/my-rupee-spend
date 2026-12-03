import { Router } from 'express';
import {
  createSettlement,
  createSharedExpense,
  createSharedTrip,
  deleteSharedExpense,
  deleteSharedTrip,
  getSettlements,
  getSharedExpenses,
  getSharedTripDashboard,
  invitePartner,
  joinByInviteToken,
  listSharedTrips,
  respondToInvitation,
  updateSharedExpense,
  updateSharedTrip,
} from '../controllers/sharedTripController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  createSettlementSchema,
  createSharedExpenseSchema,
  createSharedTripSchema,
  invitePartnerSchema,
  joinTokenParamSchema,
  respondInvitationSchema,
  sharedExpenseParamSchema,
  sharedTripIdParamSchema,
  updateSharedExpenseSchema,
  updateSharedTripSchema,
} from '../validators/sharedTripValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', listSharedTrips);
router.post('/', validate(createSharedTripSchema), createSharedTrip);
router.post('/join/:inviteToken', validate(joinTokenParamSchema), joinByInviteToken);

router.get('/:tripId', validate(sharedTripIdParamSchema), getSharedTripDashboard);
router.patch('/:tripId', validate(updateSharedTripSchema), updateSharedTrip);
router.delete('/:tripId', validate(sharedTripIdParamSchema), deleteSharedTrip);

router.post('/:tripId/invite', validate(invitePartnerSchema), invitePartner);
router.post('/:tripId/invitations/respond', validate(respondInvitationSchema), respondToInvitation);

router.get('/:tripId/expenses', validate(sharedTripIdParamSchema), getSharedExpenses);
router.post('/:tripId/expenses', validate(createSharedExpenseSchema), createSharedExpense);
router.patch('/:tripId/expenses/:expenseId', validate(updateSharedExpenseSchema), updateSharedExpense);
router.delete('/:tripId/expenses/:expenseId', validate(sharedExpenseParamSchema), deleteSharedExpense);

router.get('/:tripId/settlements', validate(sharedTripIdParamSchema), getSettlements);
router.post('/:tripId/settlements', validate(createSettlementSchema), createSettlement);

export default router;
