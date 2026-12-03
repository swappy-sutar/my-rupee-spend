# SpendWise — System Architecture & Technical Design

## 1. Executive Summary & Requirements Analysis

**SpendWise** is a mobile-first Progressive Web Application (PWA) for personal finance management, travel expense tracking, and shared expense splitting. It is designed around strict financial accuracy (integer paise arithmetic), timezone-aware reporting (`Asia/Kolkata` default display/aggregation with UTC storage), multi-user data isolation, and offline-resilient mobile usage.

### 1.1 Functional Requirements

| Domain | Core Capabilities |
| :--- | :--- |
| **Daily Income & Expenses** | Create, edit, delete, filter, sort, search, and paginate daily income and expense entries with category, payment method, notes, and timestamps. |
| **Time-Series Analytics** | Calculate daily, weekly, monthly, and yearly income, expenses, net savings, and category breakdowns aligned to `Asia/Kolkata` calendar boundaries. |
| **Category Management** | Pre-seeded default categories (Food, Transport, Accommodation, Utilities, Salary, etc.) plus user-defined custom categories with icons, colors, and type (`income` / `expense` / `both`). |
| **Travel History & Activities** | Maintain complete trip records (solo or shared) with destination, date range, trip budget, status, and associated trip activities (itinerary items, costs, completion status). |
| **Shared Trips & Partner Expenses** | Invite partners/participants to trips, log shared expenses paid by any participant, support flexible split modes (`equal`, `exact`, `percentage`, `shares`), compute net balances, simplify debts, and record settlements. |
| **Budgets & Spending Patterns** | Configure overall or per-category budgets (`weekly`, `monthly`, `yearly`), track real-time utilization, trigger threshold warnings (e.g., 80%, 100%), and visualize spending trends. |
| **PWA & Offline Drafts** | Installable mobile-first web app with Service Worker caching for the app shell and IndexedDB-backed offline draft queue with idempotent background/foreground sync. |

### 1.2 Non-Functional & Architectural Requirements

1. **Financial Precision**: All monetary amounts are stored and calculated exclusively as **64-bit integer paise** (e.g., `₹149.50` = `14950`). Floating-point arithmetic is forbidden on monetary values in both backend services and frontend calculations.
2. **Temporal Consistency**: All database timestamps are persisted in **UTC** (`Date` / ISO-8601). All calendar boundaries (start/end of day, week, month, year) and chart groupings default to **`Asia/Kolkata` (IST, UTC+05:30)** to prevent late-night IST transactions from shifting across UTC midnight boundaries.
3. **Currency Standard**: Default currency is **`INR`** (`₹`), formatted on the client via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.
4. **User-Level Data Isolation**: Every personal resource (`Transaction`, `Category`, `Budget`) is strictly scoped to `userId`. Collaborative resources (`Trip`, `TripActivity`, `SharedExpense`, `Settlement`) enforce explicit participant membership checks at the service/middleware boundary.
5. **Clean Separation & Principles**: Strict frontend/backend decoupling over a versioned REST API (`/api/v1`), MVC + Service Layer backend, SOLID/DRY adherence, centralized error handling, and uniform response envelopes.
6. **Mobile-First UX**: Responsive bottom-navigation shell on mobile viewports (`< 768px`), transitioning seamlessly to a sidebar layout on tablet/desktop, with touch-friendly targets (`>= 44px`).

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Mobile-First PWA Client (React + Vite)"]
        UI["Pages & Reusable UI Components<br/>(Tailwind CSS + Lucide + Recharts)"]
        Form["React Hook Form + Client Validation"]
        State["Zustand Stores<br/>(authStore, expenseStore, tripStore, syncStore)"]
        API["Axios Client<br/>(JWT Interceptor + Token Refresh Queue)"]
        IDB["IndexedDB (idb)<br/>(Offline Drafts & Sync Outbox)"]
        SW["Service Worker (Workbox / vite-plugin-pwa)<br/>(App Shell Precache + Asset Runtime Cache)"]
    end

    subgraph Server["Node.js + Express REST API (/api/v1)"]
        MW["Middleware Pipeline<br/>(Helmet, CORS, Rate Limit, RequestID, Auth, Zod Validate)"]
        Ctrl["Controllers (Thin HTTP Layer)<br/>(Parse req, invoke service, format response)"]
        Svc["Service Layer (Business Logic)<br/>(Analytics, Split Engine, Settlement Simplifier, Auth)"]
        Model["Mongoose Models & Repositories<br/>(Schema Validation, Indexes, Tenant Scoping)"]
        Err["Centralized Error Handler<br/>(AppError, Mongoose, Zod -> Standard Error JSON)"]
    end

    subgraph Data["Persistence Layer"]
        Mongo[("MongoDB<br/>(UTC Timestamps, Integer Paise)")]
    end

    UI --> Form
    UI --> State
    State --> API
    State --> IDB
    API -->|HTTPS + JSON| MW
    SW -.->|Intercepts Static & Navigation| UI
    MW --> Ctrl --> Svc --> Model --> Mongo
    MW -.->|next(err)| Err
    Ctrl -.->|next(err)| Err
```

---

## 3. Monorepo & Layer Organization

### 3.1 Proposed Repository Layout

```text
my-rupee-spend/
├── docs/                           # Architecture, schema, API, and roadmap docs
├── frontend/                       # React + Vite PWA client
│   ├── public/                     # PWA icons, static manifest assets
│   ├── src/
│   │   ├── app/                    # Router configuration, route guards, App shell
│   │   ├── components/
│   │   │   ├── ui/                 # Reusable primitives (Button, Input, Modal, BottomSheet, MoneyDisplay)
│   │   │   ├── layout/             # MobileBottomNav, Sidebar, Header, OfflineBanner
│   │   │   └── charts/             # Recharts wrappers (TrendChart, CategoryDonut, BudgetBar)
│   │   ├── features/               # Feature modules (auth, transactions, categories, budgets, trips, shared)
│   │   ├── hooks/                  # useOnlineStatus, useSyncOutbox, useDebounce, useCurrency
│   │   ├── lib/
│   │   │   ├── api/                # Axios instance, interceptors, endpoint modules
│   │   │   ├── db/                 # IndexedDB wrapper (drafts & outbox store)
│   │   │   └── utils/              # Paise <-> INR formatters, Asia/Kolkata date helpers, split preview
│   │   ├── stores/                 # Zustand stores (useAuthStore, useUiStore, useSyncStore)
│   │   └── main.jsx
│   └── vite.config.js              # Vite + VitePWA configuration
└── backend/                        # Node.js + Express MVC + Service API
    ├── src/
    │   ├── config/                 # env validation (Zod), db connection, cors, logger
    │   ├── constants/              # HTTP status codes, error codes, default categories, timezone
    │   ├── middlewares/            # auth, validate (Zod), errorHandler, notFound, rateLimiter, requestId
    │   ├── models/                 # Mongoose schemas (User, RefreshToken, Category, Transaction, Trip, ...)
    │   ├── services/               # Pure business logic & data orchestration
    │   ├── controllers/            # Thin HTTP adapters calling services
    │   ├── routes/                 # Express v1 routers per module
    │   ├── validators/             # Zod schemas for body, query, and params
    │   ├── utils/                  # AppError, apiResponse, pagination, money (paise), dateTz, splitCalculator
    │   ├── app.js                  # Express app composition
    │   └── server.js               # Entry point & graceful shutdown
    └── package.json
```

### 3.2 Backend MVC + Service Layer Responsibilities (SOLID & DRY)

| Layer | Responsibility | Strict Boundaries |
| :--- | :--- | :--- |
| **Routes** | Bind HTTP verbs & URL paths to validation middleware, auth guards, and controller handlers. | Zero business logic, zero DB access. |
| **Validators (Zod)** | Validate and coerce `req.body`, `req.query`, `req.params`; strip unknown fields (`.strict()` / `.strip()`). | No DB queries; pure structural/type validation. |
| **Controllers** | Extract validated inputs and `req.user`, invoke the appropriate service method, return standard JSON envelope via `sendSuccess()`. | No Mongoose queries, no financial math, no `try/catch` boilerplate (use `asyncHandler` wrapper). |
| **Services** | Own all business rules, ownership/participant verification, MongoDB transactions, aggregation pipelines, split/settlement math. | Express-agnostic (`req`/`res` never passed into services). Throws typed `AppError` subclasses. |
| **Models** | Define Mongoose schemas, field constraints, compound indexes, and serialization transforms (`toJSON`). | No HTTP awareness; schema invariants only. |

### 3.3 Standardized API Response & Error Handling

All responses follow a single predictable contract:

- **Success Envelope** (`utils/apiResponse.js`):
  ```json
  {
    "success": true,
    "message": "Transactions retrieved successfully",
    "data": [],
    "meta": {
      "page": 1,
      "limit": 20,
      "total": 84,
      "totalPages": 5,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
  ```
- **Centralized Error Handling** (`middlewares/errorHandler.js`):
  - Custom `AppError` hierarchy (`BadRequestError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409, `ValidationError` 422).
  - Normalizes `ZodError`, Mongoose `ValidationError`, Mongoose `CastError` (invalid ObjectId -> 400), and MongoDB duplicate key `E11000` (-> 409) into:
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Request validation failed",
      "details": [
        { "field": "amountPaise", "message": "Must be a positive integer" }
      ]
    },
    "requestId": "req_9f2a1c"
  }
  ```
  - Stack traces are logged server-side and **never** leaked in production responses (`NODE_ENV === 'production'`).

---

## 4. Core Architectural Flows

### 4.1 Authentication & User-Level Data Isolation

SpendWise uses a **dual-token JWT strategy** balancing mobile PWA UX with strong revocation and XSS/CSRF resilience:

1. **Password Hashing**: `bcrypt` with cost factor `12` (`BCRYPT_SALT_ROUNDS` via env).
2. **Access Token (Short-Lived JWT, e.g., 15 minutes)**:
   - Signed with `JWT_ACCESS_SECRET` (HS256), containing `{ sub: userId, email, tokenVersion }`.
   - Held **in memory** inside Zustand (`authStore`) on the frontend (never in `localStorage`) and sent via `Authorization: Bearer <token>`.
3. **Refresh Token (Long-Lived Opaque/JWT, e.g., 30 days)**:
   - Stored in an **`HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`) cookie** scoped to `/api/v1/auth` and hashed (SHA-256) in the `refresh_tokens` MongoDB collection with `expiresAt` TTL index and device metadata.
   - **Token Rotation & Reuse Detection**: Every `/auth/refresh` call invalidates the presented refresh token and issues a new pair. If a previously revoked refresh token is replayed, the entire token family for that session/user is revoked immediately to contain theft.
4. **Axios Silent Refresh Queue**:
   - On HTTP `401 TOKEN_EXPIRED`, Axios intercepts the failure, queues concurrent failed requests behind a single `/auth/refresh` promise, updates the in-memory access token, and replays queued requests seamlessly.
5. **Data Isolation Enforcement**:
   - `authenticate` middleware attaches `req.user = { id, timezone, currency }`.
   - All personal queries **always** include `{ userId: req.user.id }` inside the service layer — client-supplied `userId` in request bodies is ignored/rejected.
   - Shared trip queries verify `Trip.participants` contains `req.user.id` with active status before returning or mutating trips, activities, shared expenses, or settlements.

### 4.2 Monetary & Timezone Handling (`INR` / Paise & `Asia/Kolkata`)

- **Input Conversion**: User enters `₹ 1,250.75` in React Hook Form -> client converts string safely via integer string parsing (`rupeesToPaise("1250.75") === 125075`, avoiding `parseFloat("1250.75") * 100` floating-point quirks) -> sends `amountPaise: 125075` to the API.
- **Backend Guardrail**: Zod enforces `z.number().int().min(1).max(1_000_000_000_00)` (up to ₹100 Crore per single entry) so no decimal paise ever enters MongoDB.
- **Timezone Aggregations**:
  - Transactions store `occurredAt` in UTC.
  - Weekly/monthly/yearly endpoints use MongoDB `$dateTrunc` / `$dateToParts` with `{ timezone: user.timezone || "Asia/Kolkata" }`.
  - Example: An expense at `2026-11-30T19:00:00Z` is `2026-12-01 00:30 IST`, so it is accurately bucketed into **December** in IST reports and budgets.

### 4.3 Shared Expense Splitting & Debt Simplification Engine

All calculations execute in `backend/src/utils/splitCalculator.js` using pure integer arithmetic:

1. **Supported Split Modes**:
   - `equal`: `base = Math.floor(totalPaise / n)`, `remainder = totalPaise % n`. The extra `1` paisa is distributed deterministically to the first `remainder` participants sorted by `userId` (excluding or including payer deterministically) so `sum(splits) === totalPaise` always holds.
   - `exact`: User provides exact `amountPaise` per participant. Backend validates `sum(splits.amountPaise) === totalPaise` and every `amountPaise >= 0`.
   - `percentage`: User provides basis points or percentages (e.g., `33.33%` -> `3333` basis points, sum = `10000` bps). Largest-remainder method (Hamilton method) allocates paise so `sum(splits) === totalPaise`.
   - `shares`: User provides integer weights (e.g., `2:1:1`). Proportional floor + largest-remainder method guarantees exact sum to `totalPaise`.
2. **Net Balance Calculation (Per Trip or Partner Pair)**:
   - For each active `SharedExpense`:
     - Payer's net balance increases by `+totalAmountPaise`.
     - Each participant `u`'s net balance decreases by `-split.amountPaise`.
   - For each confirmed `Settlement` (`fromUserId` pays `toUserId` `amountPaise`):
     - `fromUserId`'s net balance increases by `+amountPaise` (debt reduced).
     - `toUserId`'s net balance decreases by `-amountPaise` (credit settled).
   - **Invariant**: Sum of all participants' net balances in a trip is **always `0`**.
3. **Minimum-Transaction Debt Simplification**:
   - Partition participants into **Creditors** (`net > 0`) and **Debtors** (`net < 0`).
   - Greedily match the largest debtor with the largest creditor (`transfer = min(|debt|, credit)`), emitting `{ fromUserId, toUserId, amountPaise: transfer }` until all balances reach `0`.
   - Reduces up to $N(N-1)/2$ pairwise debts into at most $N - 1$ suggested settlements.
4. **Personal Analytics vs. Shared Expenses (No Double-Counting)**:
   - Personal `Transaction` documents represent personal cashflow/expenses.
   - `SharedExpense` documents live in the trip/shared ledger.
   - Analytics endpoints support an `includeSharedShare=true|false` option (default `true` on dashboard summary if desired, or cleanly separated into **Personal Spend** + **Your Trip Share** breakdown) using the user's `splits[].amountPaise` rather than raw `totalAmountPaise` paid upfront, preventing double counting when settling up.

---

## 5. PWA & Offline Architecture

SpendWise is built for Indian mobile networks (spotty transit/travel connectivity during trips):

1. **Service Worker (`vite-plugin-pwa` + Workbox)**:
   - **Precache**: App shell (`index.html`, JS/CSS bundles, fonts, SVG icons, offline fallback page).
   - **Runtime Cache**:
     - `CacheFirst` for immutable static assets and icons.
     - `NetworkFirst` (short timeout, e.g., 3s) for read-only API `GET` responses (`categories`, `trips`, recent `transactions`) so users can browse history and trips offline.
     - **Never cache** `/api/v1/auth/*` or mutating `POST`/`PATCH`/`DELETE` responses in Workbox HTTP cache.
2. **IndexedDB (`idb`) Offline Drafts & Outbox Store**:
   - **Object Store 1 — `drafts`**: Autosaves incomplete forms (expense entry, trip activity, shared expense) locally as the user types, surviving app close/refresh.
   - **Object Store 2 — `syncOutbox`**: Queues offline mutations (`CREATE_TRANSACTION`, `CREATE_TRIP_ACTIVITY`, `CREATE_SHARED_EXPENSE`) with:
     - `clientDraftId` (UUID v4 generated on client)
     - `entityType`, `payload`, `createdAt`, `status` (`pending | syncing | failed`), `retryCount`, `lastError`.
3. **Idempotent Sync & Conflict Resolution**:
   - Every offline-queued `POST` carries `X-Idempotency-Key: <clientDraftId>` (stored as a sparse unique index `(userId, clientDraftId)` on MongoDB).
   - When `navigator.onLine` returns or the user taps **Sync Now**:
     - The outbox flushes sequentially in FIFO order.
     - If a request was already processed by the server before a network drop, the backend returns the existing resource (`200 OK` / idempotent hit) instead of creating a duplicate.
     - If an offline edit targets a record modified or deleted on the server (`409 Conflict` / `404 Not Found`), the item is marked `failed` in the outbox and surfaced in a **Sync Conflict Drawer** for user resolution (Keep Local / Discard).
   - **Auth Guard for Offline Queue**: If the access token expired while offline, the sync worker refreshes the session first; if the refresh token also expired, pending drafts remain safely encrypted/isolated per `userId` in IndexedDB until the user re-authenticates.

---

## 6. Security Risks & Mitigations

| Risk | Threat Vector | Mitigation Strategy |
| :--- | :--- | :--- |
| **IDOR / Broken Object-Level Authorization** | User A alters `id` in `/transactions/:id` or `/trips/:tripId` to read/modify User B's data. | Service-layer queries strictly enforce `{ _id, userId: req.user.id }` for personal docs and `{ _id, 'participants.userId': req.user.id }` for shared docs. |
| **XSS & JWT Token Theft** | Malicious script reads JWT from `localStorage` and exfiltrates credentials. | Access tokens stay in **JS memory only**; refresh tokens live in `HttpOnly`, `Secure`, `SameSite` cookies. Strict CSP headers via `helmet`. |
| **NoSQL Operator Injection** | Attacker passes `{ "$ne": null }` in login/filter payloads to bypass checks or dump records. | Zod validates exact primitive types (`z.string()`, `z.number().int()`) and strips unknown keys; enable Mongoose `sanitizeFilter` and avoid raw query object spreading. |
| **Monetary & Split Tampering** | Negative amounts, floating-point rounding exploits, or splits not summing to `totalAmountPaise`. | Integer-only paise validation (`> 0`), server-side recalculation/verification of all splits, ignoring client-computed balances. |
| **Settlement Race Conditions** | Double-click or concurrent settlement requests create duplicate debt repayments. | Idempotency keys (`clientDraftId`) + MongoDB multi-document transactions (`session.withTransaction`) when recording settlements or updating trip states. |
| **Brute-Force & Credential Stuffing** | Automated login/register/refresh floods. | `express-rate-limit` tiered limits: strict on `/auth/login` & `/auth/register` (e.g., 10 req / 15 min per IP), moderate on general `/api/v1/*`. |
| **Privilege Escalation in Shared Trips** | Non-owner deletes a trip or removes the trip owner. | Role checks (`owner` vs `participant`) inside `tripService`: only `owner` can delete the trip or change roles/remove members; participants can log/edit expenses per trip policy. |
| **Sensitive Config & Error Leaks** | Stack traces, DB URIs, or JWT secrets exposed in logs/responses. | Startup Zod validation of `process.env`; centralized error handler masks internal 500 errors in production; `.env` excluded via `.gitignore`. |

---

## 7. Pagination, Filtering & Sorting Standard

All collection endpoints (`GET /transactions`, `GET /trips`, `GET /trips/:tripId/activities`, `GET /trips/:tripId/expenses`, `GET /settlements`) implement a shared query helper (`utils/queryBuilder.js`):

- **Pagination**: `?page=1&limit=20` (defaults: `page=1`, `limit=20`; hard cap `limit <= 100`).
- **Sorting**: `?sortBy=occurredAt&sortOrder=desc` — `sortBy` is **whitelisted per resource** (prevents arbitrary field sorting / index bypass).
- **Filtering**: Resource-specific typed filters validated by Zod (date ranges in ISO-8601 UTC or `YYYY-MM-DD` interpreted in `Asia/Kolkata`, `categoryId`, `type`, `minAmountPaise`, `maxAmountPaise`, `search` regex-escaped text filter).
