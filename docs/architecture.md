# 🏗️ my₹spend — System Architecture & Offline PWA Design

## 🌐 1. High-Level Architecture

**my₹spend** is a monorepo composed of a React 18 SPA/PWA (`client/`) and a Node.js/Express REST + Socket.IO API (`server/`) backed by MongoDB.

```mermaid
flowchart LR
  Browser["React 18 + Vite PWA (client/)"] -->|"HTTPS REST (/api/v1/*) + HttpOnly Cookie"| Express["Express 4 API (server/src/app.js)"]
  Browser -->|"WSS / Socket.IO (/socket.io/)"| Socket["Socket.IO Server (socketServer.js)"]
  Browser <-->|"Offline Cache & Outbox"| IDB["IndexedDB (myspend_offline_v1)"]
  Express --> AuthMW["authenticate + rateLimiter + Zod validate"]
  AuthMW --> Controllers["Controllers -> Services"]
  Controllers --> Mongoose["Mongoose Models (MongoDB)"]
  Socket --> Mongoose
  Job["Recurring Expense Scheduler (15m)"] --> Mongoose
```

---

## 🔄 2. API Request Lifecycle

Every REST request enters [server/src/app.js](file:///e:/SELF-PROJECTS/my-rupee-spend/server/src/app.js) and flows through:

1. **`requestId`**: Assigns/propagates `X-Request-Id` (`req.id`).
2. **`helmet`**: Sets security headers including `Content-Security-Policy` (`frameAncestors: ["'none'"]`, `objectSrc: ["'none'"]`).
3. **`cors`**: Validates `Origin` against `CLIENT_URL` (`credentials: true`).
4. **Body & Cookie Parsers**: `express.json({ limit: '1mb' })`, `express.urlencoded({ limit: '1mb' })`, `cookieParser()`.
5. **`apiRateLimiter`**: Global `/api/v1` limit (`300` req / `15m`).
6. **Route Middleware**:
   - `authenticate`: Verifies `Bearer` JWT (`HS256`, issuer, audience, `type: 'access'`), loads active `User`, and checks `user.tokenVersion === decoded.tokenVersion`.
   - Route-specific rate limiters (`authRateLimiter`, `refreshRateLimiter`, `joinCodeRateLimiter`, `intimacyRateLimiter`, `menstrualRateLimiter`, `partnerMoneyRateLimiter`, `personalHabitRateLimiter`).
   - `validate(schemas)`: Runs Zod `.strict()` schemas over `params`, `query`, and `body`; throws `ValidationError` (`422`) on failure.
7. **Controller & Service**: Executes business logic, ownership/consent checks, AES-256-GCM encryption/decryption, and `runInTransaction` where supported.
8. **Response / Error Handler**: Returns standardized `{ success, message, data, meta? }` or normalized `{ success: false, error: { code, message, details? }, requestId }`.

---

## 🔐 3. Authentication & Token Rotation Flow

```mermaid
sequenceDiagram
  participant C as "React Client (Memory + Cookie)"
  participant A as "Auth API (/api/v1/auth)"
  participant DB as "MongoDB (User, RefreshToken)"

  C->>A: "POST /login { email, password }"
  A->>DB: "Verify bcrypt hash & issue RefreshToken (SHA-256)"
  A-->>C: "200 { accessToken (15m), user } + Set-Cookie: refreshToken (HttpOnly, SameSite=Lax)"
  C->>A: "GET /api/v1/expenses (Authorization: Bearer accessToken)"
  A-->>C: "200 OK (or 401 TOKEN_EXPIRED)"
  C->>A: "POST /refresh (HttpOnly Cookie)"
  A->>DB: "Atomic findOneAndUpdate(tokenHash, isRevoked=false -> true)"
  alt "Valid unrevoked token"
    A->>DB: "Issue rotated RefreshToken in same familyId"
    A-->>C: "200 { accessToken, user } + Set-Cookie: rotated refreshToken"
  else "Reused / revoked token"
    A->>DB: "Revoke entire familyId"
    A-->>C: "401 Refresh token has been revoked"
  end
```

---

## 🗄️ 4. Database Architecture & Integrity

- **Integer Paise Precision**: All monetary fields (`amountPaise`, `limitPaise`, `totalAmountPaise`, `outstandingPaise`, `budgetPaise`) are stored as integers (`1 INR = 100 paise`) to prevent floating-point drift.
- **Timezone Consistency**: Date boundaries use `Asia/Kolkata` (`UTC+05:30`) helpers in [dateTz.js](file:///e:/SELF-PROJECTS/my-rupee-spend/server/src/utils/dateTz.js) and [menstrualDate.js](file:///e:/SELF-PROJECTS/my-rupee-spend/server/src/utils/menstrualDate.js).
- **Transactions**: [runInTransaction](file:///e:/SELF-PROJECTS/my-rupee-spend/server/src/utils/dbTransaction.js) wraps multi-document mutations in a Mongoose session when connected to a MongoDB replica set, falling back gracefully on standalone MongoDB instances.
- **Field-Level Encryption**: Sensitive notes and health arrays (`IntimacyRecord`, `MenstrualPeriod`, `DailySymptom`, `PersonalHabitRecord`) store `{ iv, tag, data }` AES-256-GCM objects encrypted via [intimacyCrypto.js](file:///e:/SELF-PROJECTS/my-rupee-spend/server/src/utils/intimacyCrypto.js) and [menstrualCrypto.js](file:///e:/SELF-PROJECTS/my-rupee-spend/server/src/utils/menstrualCrypto.js).

---

## 📲 5. PWA & Offline Synchronization Architecture

### Service Worker (`client/public/sw.js`)
- **App Shell Cache (`myspend-shell-v1`)**: Pre-caches `/`, `/index.html`, `/manifest.webmanifest`, `/icon-192.png`, and `/icon-512.png`.
- **Bypassed Paths**: Requests to `/api/` and `/socket.io/` are never intercepted by the Service Worker.
- **Navigation & Assets**: Network-First for SPA navigation (falling back to cached `/index.html`); Cache-First with background network update for static assets.
- **Background Sync & Notifications**: Listens for `sync` (`myspend-outbox-sync`) and posts `TRIGGER_OUTBOX_SYNC` to open windows; handles `notificationclick` deep-link navigation.

### IndexedDB (`myspend_offline_v1`) & Outbox (`useOfflineSyncStore.js`)
- **`kv_cache` Store**: Caches successful `GET` API responses keyed by `get:${userId}:${url}?${sortedParams}`. Sensitive endpoints (`/auth/`, `/health`, `/intimacy`, `/menstrual-tracker`, `/personal-habits`) are **excluded** from caching.
- **`outbox` Store**: Queues offline mutations (`POST`, `PATCH`, `PUT`, `DELETE`) tagged with `userId` and `tempId`.
- **Mutation Coalescing**: Modifying or deleting a `temp_*` offline record updates or cancels the queued `POST` directly in IndexedDB before sync.
- **User Isolation & Logout Cleanup**: `refreshOutbox()` and `syncOutbox()` filter strictly by the active `userId`. On logout (`clearAuth()`), `clearOutbox()` and `clearCache()` wipe IndexedDB stores and reset outbox state.
- **Conflict Handling (Current Behavior)**: Sync replays queued mutations sequentially with `X-Offline-Sync: 1`. Network errors pause sync; non-network `4xx`/`5xx` validation/server errors drop the failing item from the outbox and surface an error toast. *(Interactive merge-conflict UI is not implemented.)*
