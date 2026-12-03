import { Router } from 'express';
import {
  createTrip,
  createTripActivity,
  createTripExpense,
  deleteTrip,
  deleteTripActivity,
  getTravelHistory,
  getTripActivities,
  getTripById,
  getTripExpenses,
  getTrips,
  linkTripExpense,
  unlinkTripExpense,
  updateTrip,
  updateTripActivity,
} from '../controllers/tripController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  createActivitySchema,
  createTripExpenseSchema,
  createTripSchema,
  linkTripExpenseSchema,
  listTripsQuerySchema,
  tripActivityParamSchema,
  tripExpenseParamSchema,
  tripIdParamSchema,
  updateActivitySchema,
  updateTripSchema,
} from '../validators/tripValidator.js';

const router = Router();

router.use(authenticate);

router.get('/history', getTravelHistory);
router.get('/', validate(listTripsQuerySchema), getTrips);
router.post('/', validate(createTripSchema), createTrip);
router.get('/:tripId', validate(tripIdParamSchema), getTripById);
router.patch('/:tripId', validate(updateTripSchema), updateTrip);
router.delete('/:tripId', validate(tripIdParamSchema), deleteTrip);

router.get('/:tripId/activities', validate(tripIdParamSchema), getTripActivities);
router.post('/:tripId/activities', validate(createActivitySchema), createTripActivity);
router.patch('/:tripId/activities/:activityId', validate(updateActivitySchema), updateTripActivity);
router.delete('/:tripId/activities/:activityId', validate(tripActivityParamSchema), deleteTripActivity);

router.get('/:tripId/expenses', validate(tripIdParamSchema), getTripExpenses);
router.post('/:tripId/expenses', validate(createTripExpenseSchema), createTripExpense);
router.post('/:tripId/expenses/link', validate(linkTripExpenseSchema), linkTripExpense);
router.delete('/:tripId/expenses/:expenseId/unlink', validate(tripExpenseParamSchema), unlinkTripExpense);

export default router;
