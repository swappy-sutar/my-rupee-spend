import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { corsOptions } from '../config/cors.js';
import { IntimacyConsent } from '../models/IntimacyConsent.js';
import { PartnerConnection } from '../models/PartnerConnection.js';
import { SharedTrip } from '../models/SharedTrip.js';
import { TripMember } from '../models/TripMember.js';
import { User } from '../models/User.js';
import { verifyAccessToken } from '../utils/token.js';

export const SHARED_TRIP_EVENTS = Object.freeze({
  TRIP_UPDATED: 'trip:updated',
  TRIP_MEMBER_JOINED: 'trip:member-joined',
  TRIP_MEMBER_LEFT: 'trip:member-left',
  TRIP_DELETED: 'trip:deleted',
  EXPENSE_CREATED: 'expense:created',
  EXPENSE_UPDATED: 'expense:updated',
  EXPENSE_DELETED: 'expense:deleted',
  ACTIVITY_CREATED: 'activity:created',
  ACTIVITY_UPDATED: 'activity:updated',
  ACTIVITY_DELETED: 'activity:deleted',
  SETTLEMENT_CREATED: 'settlement:created',
  SETTLEMENT_UPDATED: 'settlement:updated',
  BUDGET_UPDATED: 'budget:updated',
  MEMBER_ONLINE: 'member:online',
  MEMBER_OFFLINE: 'member:offline',
  MEMBER_PRESENCE_UPDATED: 'member:presence-updated',
});

export const PARTNER_MONEY_EVENTS = Object.freeze({
  TRANSFER_CREATED: 'partner-money:transfer-created',
  REPAYMENT_CREATED: 'partner-money:repayment-created',
  TRANSFER_UPDATED: 'partner-money:transfer-updated',
  TRANSFER_CANCELLED: 'partner-money:transfer-cancelled',
  BALANCE_UPDATED: 'partner-money:balance-updated',
  NOTIFICATION: 'partner-money:notification',
});

export const INTIMACY_EVENTS = Object.freeze({
  RECORD_CREATED: 'intimacy:record-created',
  RECORD_UPDATED: 'intimacy:record-updated',
  RECORD_DELETED: 'intimacy:record-deleted',
  SHARING_REVOKED: 'intimacy:sharing-revoked',
});

function getIntimacyRoomName(pairKey) {
  return `intimacy:${String(pairKey)}`;
}

export function emitIntimacyEvent(
  targetUserIds,
  eventName,
  { recordId = null, action = 'UPDATED', visibility = 'shared', actorId = null } = {}
) {
  if (!ioInstance) return;
  const targets = Array.from(
    new Set((Array.isArray(targetUserIds) ? targetUserIds : [targetUserIds]).filter(Boolean).map(String))
  );
  if (targets.length === 0) return;

  // Never emit notes, locations, ratings, or sensitive details over Socket.IO
  const payload = {
    eventId: crypto.randomUUID(),
    recordId: recordId ? String(recordId) : null,
    action,
    visibility,
    actorId: actorId ? String(actorId) : null,
    timestamp: new Date().toISOString(),
  };

  for (const uid of targets) {
    ioInstance.to(getUserRoomName(uid)).emit(eventName, payload);
  }
}

function getUserRoomName(userId) {
  return `user:${String(userId)}`;
}

export function emitUserEvent(
  userIds,
  eventName,
  { entityId = null, action = 'UPDATED', data = null, actorId = null } = {}
) {
  if (!ioInstance) return;
  const targets = Array.from(
    new Set((Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean).map(String))
  );
  if (targets.length === 0) return;

  const payload = {
    eventId: crypto.randomUUID(),
    entityId: entityId ? String(entityId) : null,
    action,
    data,
    actorId: actorId ? String(actorId) : null,
    timestamp: new Date().toISOString(),
  };

  for (const uid of targets) {
    ioInstance.to(getUserRoomName(uid)).emit(eventName, payload);
  }
}

let ioInstance = null;

// Map<tripId, Map<userId, { user: { id, name, avatarUrl }, socketIds: Set<string>, lastActiveAt: string }>>
const tripPresence = new Map();

function getTripRoomName(sharedTripId) {
  return `shared-trip:${String(sharedTripId)}`;
}

export function getTripPresenceSnapshot(sharedTripId) {
  const tid = String(sharedTripId);
  const membersMap = tripPresence.get(tid);
  if (!membersMap) return [];

  return Array.from(membersMap.values()).map((entry) => ({
    userId: entry.user.id,
    name: entry.user.name,
    avatarUrl: entry.user.avatarUrl,
    online: entry.socketIds.size > 0,
    lastActiveAt: entry.lastActiveAt,
  }));
}

function markUserOnline(tripId, socket) {
  const tid = String(tripId);
  if (!tripPresence.has(tid)) {
    tripPresence.set(tid, new Map());
  }
  const membersMap = tripPresence.get(tid);
  const uid = socket.user.id;
  const now = new Date().toISOString();

  let entry = membersMap.get(uid);
  const wasOffline = !entry || entry.socketIds.size === 0;
  if (!entry) {
    entry = {
      user: {
        id: uid,
        name: socket.user.name,
        avatarUrl: socket.user.avatarUrl || null,
      },
      socketIds: new Set(),
      lastActiveAt: now,
    };
    membersMap.set(uid, entry);
  }
  entry.user.name = socket.user.name;
  entry.user.avatarUrl = socket.user.avatarUrl || null;
  entry.socketIds.add(socket.id);
  entry.lastActiveAt = now;

  return { wasOffline, entry };
}

function markUserOffline(tripId, socket) {
  const tid = String(tripId);
  const membersMap = tripPresence.get(tid);
  if (!membersMap) return { wentOffline: false, entry: null };

  const uid = socket.user.id;
  const entry = membersMap.get(uid);
  if (!entry) return { wentOffline: false, entry: null };

  entry.socketIds.delete(socket.id);
  entry.lastActiveAt = new Date().toISOString();

  return {
    wentOffline: entry.socketIds.size === 0,
    entry,
  };
}

export function emitTripEvent(
  sharedTripId,
  eventName,
  { entityId = null, action = 'UPDATED', data = null, actorId = null } = {}
) {
  if (!ioInstance || !sharedTripId) return;
  const tid = String(sharedTripId);
  const payload = {
    eventId: crypto.randomUUID(),
    sharedTripId: tid,
    entityId: entityId ? String(entityId) : null,
    action,
    data,
    actorId: actorId ? String(actorId) : null,
    timestamp: new Date().toISOString(),
  };
  ioInstance.to(getTripRoomName(tid)).emit(eventName, payload);
}

export async function removeUserFromTripRoom(sharedTripId, userId) {
  if (!ioInstance || !sharedTripId || !userId) return;
  const tid = String(sharedTripId);
  const uid = String(userId);
  const room = getTripRoomName(tid);
  const sockets = await ioInstance.in(room).fetchSockets();
  for (const s of sockets) {
    if (s.user?.id === uid) {
      s.leave(room);
      s.joinedTrips?.delete(tid);
      markUserOffline(tid, s);
    }
  }
  emitTripEvent(tid, SHARED_TRIP_EVENTS.MEMBER_PRESENCE_UPDATED, {
    entityId: uid,
    action: 'PRESENCE_UPDATED',
    data: { presence: getTripPresenceSnapshot(tid) },
    actorId: uid,
  });
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: corsOptions,
    transports: ['websocket', 'polling'],
  });

  ioInstance.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || '';
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const token = socket.handshake.auth?.token || bearerToken;

      if (!token) {
        return next(new Error('Authentication token is required'));
      }

      const decoded = verifyAccessToken(token);
      const user = await User.findOne({ _id: decoded.sub, isActive: true }).select(
        'name email avatarUrl tokenVersion'
      );

      if (!user || user.tokenVersion !== decoded.tokenVersion) {
        return next(new Error('Invalid or expired authentication token'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl || null,
      };
      socket.joinedTrips = new Set();
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.join(getUserRoomName(socket.user.id));

    socket.on('trip:join-room', async ({ sharedTripId } = {}, ack) => {
      try {
        if (!sharedTripId || !mongoose.Types.ObjectId.isValid(sharedTripId)) {
          ack?.({ ok: false, error: 'Invalid shared trip ID' });
          return;
        }

        const [trip, membership] = await Promise.all([
          SharedTrip.findOne({ _id: sharedTripId, isDeleted: false }).select('_id'),
          TripMember.findOne({
            sharedTripId,
            userId: socket.user.id,
            status: 'active',
          }).select('_id'),
        ]);

        if (!trip || !membership) {
          ack?.({ ok: false, error: 'Unauthorized: active trip membership required' });
          return;
        }

        const tid = String(sharedTripId);
        await socket.join(getTripRoomName(tid));
        socket.joinedTrips.add(tid);

        const { wasOffline, entry } = markUserOnline(tid, socket);
        const presence = getTripPresenceSnapshot(tid);

        if (wasOffline) {
          emitTripEvent(tid, SHARED_TRIP_EVENTS.MEMBER_ONLINE, {
            entityId: socket.user.id,
            action: 'ONLINE',
            data: {
              userId: socket.user.id,
              name: entry.user.name,
              avatarUrl: entry.user.avatarUrl,
              lastActiveAt: entry.lastActiveAt,
            },
            actorId: socket.user.id,
          });
        }

        emitTripEvent(tid, SHARED_TRIP_EVENTS.MEMBER_PRESENCE_UPDATED, {
          entityId: socket.user.id,
          action: 'PRESENCE_UPDATED',
          data: { presence },
          actorId: socket.user.id,
        });

        ack?.({ ok: true, presence });
      } catch {
        ack?.({ ok: false, error: 'Unable to join shared trip room' });
      }
    });

    const leaveTrip = (sharedTripId) => {
      const tid = String(sharedTripId);
      socket.leave(getTripRoomName(tid));
      socket.joinedTrips.delete(tid);
      const { wentOffline, entry } = markUserOffline(tid, socket);
      if (wentOffline && entry) {
        emitTripEvent(tid, SHARED_TRIP_EVENTS.MEMBER_OFFLINE, {
          entityId: socket.user.id,
          action: 'OFFLINE',
          data: {
            userId: socket.user.id,
            name: entry.user.name,
            avatarUrl: entry.user.avatarUrl,
            lastActiveAt: entry.lastActiveAt,
          },
          actorId: socket.user.id,
        });
      }
      emitTripEvent(tid, SHARED_TRIP_EVENTS.MEMBER_PRESENCE_UPDATED, {
        entityId: socket.user.id,
        action: 'PRESENCE_UPDATED',
        data: { presence: getTripPresenceSnapshot(tid) },
        actorId: socket.user.id,
      });
    };

    socket.on('trip:leave-room', ({ sharedTripId } = {}) => {
      if (sharedTripId && socket.joinedTrips.has(String(sharedTripId))) {
        leaveTrip(sharedTripId);
      }
    });

    socket.on('intimacy:join-room', async ({ partnerId } = {}, ack) => {
      try {
        if (!partnerId || !mongoose.Types.ObjectId.isValid(partnerId)) {
          ack?.({ ok: false, error: 'Invalid partner identifier' });
          return;
        }
        const pairKey = [String(socket.user.id), String(partnerId)].sort().join(':');
        const [connection, consent] = await Promise.all([
          PartnerConnection.findOne({ pairKey, status: 'active' }).lean(),
          IntimacyConsent.findOne({ pairKey }).lean(),
        ]);

        const bothConsented =
          Boolean(connection) &&
          Boolean(consent) &&
          consent.consents?.length === 2 &&
          consent.consents.every((entry) => entry.enabled === true);

        if (!bothConsented) {
          ack?.({ ok: false, error: 'Unauthorized intimacy channel access' });
          return;
        }

        await socket.join(getIntimacyRoomName(pairKey));
        ack?.({ ok: true, pairKey });
      } catch {
        ack?.({ ok: false, error: 'Unable to join intimacy channel' });
      }
    });

    socket.on('intimacy:leave-room', ({ partnerId } = {}) => {
      if (partnerId && mongoose.Types.ObjectId.isValid(partnerId)) {
        const pairKey = [String(socket.user.id), String(partnerId)].sort().join(':');
        socket.leave(getIntimacyRoomName(pairKey));
      }
    });

    socket.on('disconnect', () => {
      for (const tid of Array.from(socket.joinedTrips)) {
        leaveTrip(tid);
      }
    });
  });

  return ioInstance;
}
