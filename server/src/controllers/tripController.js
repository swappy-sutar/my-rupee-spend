import * as tripService from '../services/tripService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getTravelHistory = asyncHandler(async (req, res) => {
  const stats = await tripService.getTravelHistoryStats(req.user.id, req.user.timezone);
  return sendSuccess(res, {
    message: 'Travel history fetched successfully',
    data: stats,
  });
});

export const getTrips = asyncHandler(async (req, res) => {
  const { items, meta } = await tripService.listTrips(req.user.id, req.query);
  return sendSuccess(res, {
    message: 'Trips fetched successfully',
    data: items,
    meta,
  });
});

export const createTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.createTrip(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Trip created successfully',
    data: trip,
  });
});

export const getTripById = asyncHandler(async (req, res) => {
  const trip = await tripService.getTripById(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Trip fetched successfully',
    data: trip,
  });
});

export const updateTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.updateTrip(req.user.id, req.params.tripId, req.body);
  return sendSuccess(res, {
    message: 'Trip updated successfully',
    data: trip,
  });
});

export const deleteTrip = asyncHandler(async (req, res) => {
  const result = await tripService.deleteTrip(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Trip deleted successfully (linked expenses preserved)',
    data: result,
  });
});

export const getTripActivities = asyncHandler(async (req, res) => {
  const activities = await tripService.listTripActivities(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Trip activities fetched successfully',
    data: activities,
  });
});

export const createTripActivity = asyncHandler(async (req, res) => {
  const activity = await tripService.createTripActivity(
    req.user.id,
    req.params.tripId,
    req.body
  );
  return sendCreated(res, {
    message: 'Trip activity recorded successfully',
    data: activity,
  });
});

export const updateTripActivity = asyncHandler(async (req, res) => {
  const activity = await tripService.updateTripActivity(
    req.user.id,
    req.params.tripId,
    req.params.activityId,
    req.body
  );
  return sendSuccess(res, {
    message: 'Trip activity updated successfully',
    data: activity,
  });
});

export const deleteTripActivity = asyncHandler(async (req, res) => {
  const result = await tripService.deleteTripActivity(
    req.user.id,
    req.params.tripId,
    req.params.activityId
  );
  return sendSuccess(res, {
    message: 'Trip activity deleted successfully',
    data: result,
  });
});

export const getTripExpenses = asyncHandler(async (req, res) => {
  const data = await tripService.listTripExpenses(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Trip expenses fetched successfully',
    data,
  });
});

export const createTripExpense = asyncHandler(async (req, res) => {
  const expense = await tripService.createTripExpense(
    req.user.id,
    req.params.tripId,
    req.body
  );
  return sendCreated(res, {
    message: 'Trip expense created successfully',
    data: expense,
  });
});

export const linkTripExpense = asyncHandler(async (req, res) => {
  const expense = await tripService.linkExpenseToTrip(
    req.user.id,
    req.params.tripId,
    req.body.expenseId
  );
  return sendSuccess(res, {
    message: 'Expense linked to trip successfully',
    data: expense,
  });
});

export const unlinkTripExpense = asyncHandler(async (req, res) => {
  const expense = await tripService.unlinkExpenseFromTrip(
    req.user.id,
    req.params.tripId,
    req.params.expenseId
  );
  return sendSuccess(res, {
    message: 'Expense unlinked from trip successfully',
    data: expense,
  });
});
