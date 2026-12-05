# 🔌 my₹spend — WebSocket / Socket.IO Documentation

Implementation: [server/src/socket/socketServer.js](file:///e:/SELF-PROJECTS/my-rupee-spend/server/src/socket/socketServer.js) and [client/src/services/socketClient.js](file:///e:/SELF-PROJECTS/my-rupee-spend/client/src/services/socketClient.js).

---

## 🔐 1. Connection & Handshake Authentication

- **Transports**: `['websocket', 'polling']`
- **CORS**: Uses `corsOptions` (`CLIENT_URL` allowlist, `credentials: true`).
- **Authentication Middleware**:
  - Reads JWT from `socket.handshake.auth.token` or `Authorization: Bearer <token>`.
  - Verifies signature, `HS256` algorithm, `issuer`, `audience`, and `type: 'access'` via `verifyAccessToken`.
  - Queries `User.findOne({ _id: decoded.sub, isActive: true })` and verifies `user.tokenVersion === decoded.tokenVersion`.
  - Rejects unauthenticated or invalid/revoked sockets with `Error('Authentication token is required')` or `Error('Invalid or expired authentication token')`.
- **Automatic User Room**: On connect, every authenticated socket automatically joins `user:<userId>`.

---

## 📤 2. Client-to-Server Events (`4` Events)

| Event | Payload | Authorization & Ack Response |
|---|---|---|
| `trip:join-room` | `{ sharedTripId }` | Validates `ObjectId`, active `SharedTrip` (`isDeleted: false`), and active `TripMember`. Joins `shared-trip:<id>`, updates presence, emits `member:online` + `member:presence-updated`. Ack: `{ ok: true, presence }` or `{ ok: false, error }` |
| `trip:leave-room` | `{ sharedTripId }` | Leaves `shared-trip:<id>`, updates offline presence, emits `member:offline` + `member:presence-updated` |
| `intimacy:join-room` | `{ partnerId }` | Validates `ObjectId`, active `PartnerConnection`, and mutual `IntimacyConsent` (`consents.length === 2` and all `enabled: true`). Joins `intimacy:<pairKey>`. Ack: `{ ok: true, pairKey }` or `{ ok: false, error }` |
| `intimacy:leave-room` | `{ partnerId }` | Leaves `intimacy:<pairKey>` |

---

## 📥 3. Server-to-Client Events (`26` Event Constants)

### Shared Trip Room Events (`SHARED_TRIP_EVENTS`, emitted to `shared-trip:<sharedTripId>`)
Payload envelope: `{ eventId, sharedTripId, entityId, action, data, actorId, timestamp }`.

- `trip:updated`
- `trip:member-joined`
- `trip:member-left`
- `trip:deleted`
- `expense:created`
- `expense:updated`
- `expense:deleted`
- `activity:created`
- `activity:updated`
- `activity:deleted`
- `settlement:created`
- `settlement:updated`
- `budget:updated`
- `member:online`
- `member:offline`
- `member:presence-updated`

### Partner Money & User Room Events (`PARTNER_MONEY_EVENTS`, emitted to `user:<userId>`)
Payload envelope: `{ eventId, entityId, action, data, actorId, timestamp }`.

- `partner-money:transfer-created`
- `partner-money:repayment-created`
- `partner-money:transfer-updated`
- `partner-money:transfer-cancelled`
- `partner-money:balance-updated`
- `partner-money:notification` (also used for shared intimacy, habit, and menstrual partner notifications without exposing sensitive notes)

### Intimacy Events (`INTIMACY_EVENTS`, emitted to `user:<userId>`)
Privacy-safe envelope (never emits notes, locations, or ratings):
`{ eventId, recordId, action, visibility, actorId, timestamp }`.

- `intimacy:record-created`
- `intimacy:record-updated`
- `intimacy:record-deleted`
- `intimacy:sharing-revoked`

---

## 🔄 4. Reconnection & Disconnect Behavior

- **Client Reconnection**: `socketClient.js` configures `reconnection: true`, `reconnectionAttempts: Infinity`, `reconnectionDelay: 1000`, `reconnectionDelayMax: 8000`, and updates `socketInstance.auth.token` whenever the in-memory access token refreshes.
- **Disconnect Cleanup**: On `disconnect`, the server leaves all `socket.joinedTrips` rooms and broadcasts `member:offline` + `member:presence-updated` when the user's last active socket disconnects.
