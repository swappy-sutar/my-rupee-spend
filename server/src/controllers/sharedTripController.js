import * as sharedTripService from '../services/sharedTripService.js';
import { sendCreated, sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listSharedTrips = asyncHandler(async (req, res) => {
  const data = await sharedTripService.listUserSharedTrips(req.user.id);
  return sendSuccess(res, {
    message: 'Shared trips fetched successfully',
    data,
  });
});

export const createSharedTrip = asyncHandler(async (req, res) => {
  const trip = await sharedTripService.createSharedTrip(req.user.id, req.user.email, req.body);
  return sendCreated(res, {
    message: 'Shared trip created successfully',
    data: trip,
  });
});

export const getSharedTripDashboard = asyncHandler(async (req, res) => {
  const dashboard = await sharedTripService.getSharedTripDashboard(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Shared trip dashboard fetched successfully',
    data: dashboard,
  });
});

export const updateSharedTrip = asyncHandler(async (req, res) => {
  const trip = await sharedTripService.updateSharedTrip(req.user.id, req.params.tripId, req.body);
  return sendSuccess(res, {
    message: 'Shared trip updated successfully',
    data: trip,
  });
});

export const deleteSharedTrip = asyncHandler(async (req, res) => {
  const result = await sharedTripService.deleteSharedTrip(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Shared trip deleted successfully',
    data: result,
  });
});

export const invitePartner = asyncHandler(async (req, res) => {
  const result = await sharedTripService.invitePartner(req.user.id, req.params.tripId, req.body);
  return sendSuccess(res, {
    message: 'Invitation processed successfully',
    data: result,
  });
});

export const joinByInviteToken = asyncHandler(async (req, res) => {
  const trip = await sharedTripService.joinByInviteToken(
    req.user.id,
    req.user.email,
    req.params.inviteToken
  );
  return sendSuccess(res, {
    message: 'Joined shared trip successfully',
    data: trip,
  });
});

export const respondToInvitation = asyncHandler(async (req, res) => {
  const result = await sharedTripService.respondToInvitation(
    req.user.id,
    req.user.email,
    req.params.tripId,
    req.body.action
  );
  return sendSuccess(res, {
    message: `Invitation ${result.status}`,
    data: result,
  });
});

export const getSharedExpenses = asyncHandler(async (req, res) => {
  const expenses = await sharedTripService.listSharedExpenses(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Shared expenses fetched successfully',
    data: expenses,
  });
});

export const createSharedExpense = asyncHandler(async (req, res) => {
  const expense = await sharedTripService.createSharedExpense(
    req.user.id,
    req.params.tripId,
    req.body
  );
  return sendCreated(res, {
    message: 'Shared expense recorded successfully',
    data: expense,
  });
});

export const updateSharedExpense = asyncHandler(async (req, res) => {
  const expense = await sharedTripService.updateSharedExpense(
    req.user.id,
    req.params.tripId,
    req.params.expenseId,
    req.body
  );
  return sendSuccess(res, {
    message: 'Shared expense updated successfully',
    data: expense,
  });
});

export const deleteSharedExpense = asyncHandler(async (req, res) => {
  const result = await sharedTripService.deleteSharedExpense(
    req.user.id,
    req.params.tripId,
    req.params.expenseId
  );
  return sendSuccess(res, {
    message: 'Shared expense deleted successfully',
    data: result,
  });
});

export const getSettlements = asyncHandler(async (req, res) => {
  const data = await sharedTripService.listSettlements(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Settlements fetched successfully',
    data,
  });
});

export const createSettlement = asyncHandler(async (req, res) => {
  const idempotencyKey = req.get('x-idempotency-key') || null;
  const settlement = await sharedTripService.recordSettlement(
    req.user.id,
    req.params.tripId,
    req.body,
    idempotencyKey
  );
  return sendCreated(res, {
    message: 'Settlement recorded successfully',
    data: settlement,
  });
});

export const createInvitationCode = asyncHandler(async (req, res) => {
  const invitation = await sharedTripService.createInvitationCode(
    req.user.id,
    req.params.tripId,
    req.body
  );
  return sendCreated(res, {
    message: 'Invitation code generated successfully',
    data: invitation,
  });
});

export const getActiveInvitation = asyncHandler(async (req, res) => {
  const invitation = await sharedTripService.getActiveInvitation(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Active invitation fetched successfully',
    data: invitation,
  });
});

export const revokeInvitation = asyncHandler(async (req, res) => {
  const invitation = await sharedTripService.revokeInvitation(
    req.user.id,
    req.params.tripId,
    req.params.invitationId
  );
  return sendSuccess(res, {
    message: 'Invitation revoked successfully',
    data: invitation,
  });
});

export const joinByCode = asyncHandler(async (req, res) => {
  const result = await sharedTripService.joinByInvitationCode(
    req.user.id,
    req.user.email,
    req.body.code
  );
  return sendSuccess(res, {
    message: 'Joined shared trip successfully',
    data: result,
  });
});

export const listMembers = asyncHandler(async (req, res) => {
  const data = await sharedTripService.listTripMembers(req.user.id, req.params.tripId);
  return sendSuccess(res, {
    message: 'Trip members fetched successfully',
    data,
  });
});
