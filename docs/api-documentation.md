# SpendWise — REST API Documentation (`/api/v1`)

## 1. Global API Conventions

- **Base URL**: `/api/v1`
- **Content-Type**: `application/json`
- **Authentication**: `Authorization: Bearer <accessToken>` (all routes except `/health`, `/auth/register`, `/auth/login`, `/auth/refresh`)
- **Offline Sync Idempotency**: Mutating `POST` routes accept optional `X-Idempotency-Key: <clientDraftId>` (or `clientDraftId` in body) to safely deduplicate retried offline drafts.
- **Monetary Values**: All monetary fields use **integer paise** (`100` paise = `₹1.00`).
- **Timestamps**: Request and response dates use **UTC ISO-8601** (`2026-12-03T09:15:00.000Z`). Analytics endpoints accept `tz` (default `Asia/Kolkata`).

### 1.1 Standard Response Envelopes

**Success (Single Resource)**:
```json
{
  "success": true,
  "message": "Transaction created",
  "data": { "id": "674f..." }
}
```

**Success (Paginated Collection)**:
```json
{
  "success": true,
  "message": "Transactions fetched",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

**Error Response**:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input payload",
    "details": [
      { "field": "amountPaise", "message": "Expected integer, received float" }
    ]
  },
  "requestId": "req_a1b2c3"
}
```

### 1.2 Standard Error Codes

| HTTP Status | `error.code` | Description |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` / `INVALID_ID` | Malformed ObjectId or invalid request syntax |
| `401` | `UNAUTHORIZED` / `TOKEN_EXPIRED` | Missing, invalid, or expired JWT |
| `403` | `FORBIDDEN` | Authenticated user lacks ownership or trip membership |
| `404` | `NOT_FOUND` | Resource does not exist or is soft-deleted |
| `409` | `CONFLICT` / `DUPLICATE_RESOURCE` | Unique constraint violation or sync conflict |
| `422` | `VALIDATION_ERROR` | Zod schema or domain invariant failure (e.g., splits sum mismatch) |
| `429` | `RATE_LIMIT_EXCEEDED` | Too many requests from IP/session |
| `500` | `INTERNAL_SERVER_ERROR` | Unhandled server error (details masked in production) |

### 1.3 Standard Pagination, Sorting & Filtering Query Parameters

| Param | Type | Default | Constraints |
| :--- | :--- | :--- | :--- |
| `page` | Integer | `1` | `>= 1` |
| `limit` | Integer | `20` | `1 .. 100` |
| `sortBy` | String | Resource default | Whitelisted per endpoint |
| `sortOrder` | String | `desc` | `asc \| desc` |
| `search` | String | — | Max 100 chars, case-insensitive match on title/notes |

---

## 2. API Modules & Endpoints

### Module 1: System Health

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Returns API uptime, DB connectivity status, and server UTC timestamp. |

---

### Module 2: Authentication & User Profile (`/auth`, `/users`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register user, hash password (bcrypt), seed default categories, set `refreshToken` cookie, return `accessToken` + user. |
| `POST` | `/auth/login` | Public | Verify credentials, issue `accessToken` + rotated `refreshToken` cookie. |
| `POST` | `/auth/refresh` | Cookie | Validate `refreshToken` cookie, rotate token family, return new `accessToken`. |
| `POST` | `/auth/logout` | Bearer | Revoke current refresh token family and clear cookie. |
| `POST` | `/auth/logout-all` | Bearer | Increment `user.tokenVersion` and revoke all active refresh tokens across devices. |
| `GET` | `/users/me` | Bearer | Get authenticated user profile (`id`, `name`, `email`, `timezone`, `defaultCurrency`). |
| `PATCH` | `/users/me` | Bearer | Update `name`, `avatarUrl`, or `timezone`. |
| `PATCH` | `/users/me/password` | Bearer | Change password (verifies current password, revokes other sessions). |

**`POST /auth/login` Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "674f01a...",
      "name": "Aarav Sharma",
      "email": "aarav@example.com",
      "defaultCurrency": "INR",
      "timezone": "Asia/Kolkata"
    }
  }
}
```

---

### Module 3: Categories (`/categories`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/categories` | Bearer | List user's categories. Filters: `type` (`income\|expense\|both`), `includeArchived` (`true\|false`). |
| `POST` | `/categories` | Bearer | Create a custom category (`name`, `type`, `icon`, `color`). |
| `PATCH` | `/categories/:id` | Bearer | Update category `name`, `icon`, `color`, or `isArchived`. |
| `DELETE` | `/categories/:id` | Bearer | Soft-archive (`isArchived: true`) if referenced by transactions/budgets; otherwise delete. |

---

### Module 4: Personal Transactions (`/transactions`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/transactions` | Bearer | Paginated list of user's transactions. |
| `POST` | `/transactions` | Bearer | Log a new income or expense (supports `clientDraftId`). |
| `GET` | `/transactions/:id` | Bearer | Fetch single transaction owned by user. |
| `PATCH` | `/transactions/:id` | Bearer | Update amount, category, title, payment method, date, tags, or notes. |
| `DELETE` | `/transactions/:id` | Bearer | Soft-delete transaction (`isDeleted: true`). |

**`GET /transactions` Query Filters**:
- `type`: `income | expense`
- `categoryId`: Mongo ObjectId
- `paymentMethod`: `upi | cash | card | bank_transfer | wallet | other`
- `tripId`: Mongo ObjectId
- `startDate` / `endDate`: ISO-8601 UTC timestamps
- `minAmountPaise` / `maxAmountPaise`: Integer paise bounds
- `sortBy`: `occurredAt | amountPaise | createdAt`

**`POST /transactions` Request Body**:
```json
{
  "type": "expense",
  "amountPaise": 45000,
  "categoryId": "674f02b...",
  "title": "Metro & Auto Commute",
  "paymentMethod": "upi",
  "occurredAt": "2026-12-03T08:45:00.000Z",
  "notes": "Morning office commute",
  "tags": ["commute", "work"],
  "clientDraftId": "d9b1d7db-4421-4a7b-91f2-6d92a0011c01"
}
```

---

### Module 5: Analytics & Reporting (`/analytics`)

All aggregations evaluate calendar boundaries in `tz` (default `Asia/Kolkata`).

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/analytics/summary` | Bearer | Returns total income, total personal expense, shared expense share, net savings, and savings rate for a `period` (`daily\|weekly\|monthly\|yearly\|custom`) + `startDate`/`endDate` + `includeSharedShare` (`true\|false`). |
| `GET` | `/analytics/trends` | Bearer | Time-bucketed income vs. expense series (`granularity=day\|week\|month`, `range=7d\|30d\|12m\|custom`) for Recharts line/bar charts. |
| `GET` | `/analytics/categories` | Bearer | Expense or income breakdown grouped by category (`amountPaise`, `percentage`, `txCount`) for donut/bar charts. |
| `GET` | `/analytics/spending-patterns` | Bearer | Day-of-week & payment-method distribution plus month-over-month delta insights. |

**`GET /analytics/summary?period=monthly&year=2026&month=12&tz=Asia/Kolkata` Response**:
```json
{
  "success": true,
  "message": "Monthly summary calculated",
  "data": {
    "timezone": "Asia/Kolkata",
    "range": {
      "startUtc": "2026-11-30T18:30:00.000Z",
      "endUtc": "2026-12-31T18:29:59.999Z"
    },
    "totalIncomePaise": 12500000,
    "personalExpensePaise": 4125000,
    "sharedExpenseSharePaise": 650000,
    "combinedExpensePaise": 4775000,
    "netSavingsPaise": 7725000
  }
}
```

---

### Module 6: Budgets (`/budgets`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/budgets` | Bearer | List user budgets (`period`, `isActive`). |
| `GET` | `/budgets/status` | Bearer | Evaluate active budgets against current IST period spending; returns `spentPaise`, `remainingPaise`, `utilizationPercent`, and `alertState` (`ok\|warning\|exceeded`). |
| `POST` | `/budgets` | Bearer | Create an overall or category budget (`limitPaise`, `period`, `alertThresholdPercent`). |
| `PATCH` | `/budgets/:id` | Bearer | Update `limitPaise`, `alertThresholdPercent`, `name`, or `isActive`. |
| `DELETE` | `/budgets/:id` | Bearer | Delete budget configuration. |

---

### Module 7: Trips & Trip Activities (`/trips`)

Access is restricted to active trip participants (`Trip.participants.userId === req.user.id`).

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/trips` | Bearer | Paginated travel history (`status`, `tripType`, `startDate`, `endDate`, `search`). |
| `POST` | `/trips` | Bearer | Create a solo or shared trip (auto-generates `inviteCode` for shared trips). |
| `GET` | `/trips/:tripId` | Bearer | Fetch trip details, participants, budget utilization, and summary totals. |
| `PATCH` | `/trips/:tripId` | Bearer | Update trip metadata/status (owner or allowed participant). |
| `DELETE` | `/trips/:tripId` | Bearer | Soft-delete trip (`owner` only). |
| `POST` | `/trips/:tripId/invite` | Bearer | Invite partner/member by `email` or regenerate `inviteCode` (`owner` only). |
| `POST` | `/trips/join` | Bearer | Join a shared trip using `{ inviteCode }`. |
| `DELETE` | `/trips/:tripId/participants/:memberId` | Bearer | Remove a participant (`owner` only, blocked if participant has unsettled non-zero balance). |
| `GET` | `/trips/:tripId/activities` | Bearer | Paginated/sorted activities for a trip (`status`, `category`, `sortBy=scheduledAt`). |
| `POST` | `/trips/:tripId/activities` | Bearer | Add an activity to the trip itinerary. |
| `PATCH` | `/trips/:tripId/activities/:activityId` | Bearer | Update activity status, schedule, notes, or cost. |
| `DELETE` | `/trips/:tripId/activities/:activityId` | Bearer | Soft-delete activity. |

---

### Module 8: Shared Expenses & Settlements (`/shared-expenses`, `/settlements`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/shared-expenses` | Bearer | Paginated shared expenses across all trips/partners (`tripId`, `paidBy`, `startDate`, `endDate`). |
| `POST` | `/shared-expenses` | Bearer | Create a shared expense (`tripId` optional, `paidBy`, `totalAmountPaise`, `splitType`, `splits`). Server computes/verifies exact integer paise splits. |
| `GET` | `/shared-expenses/:id` | Bearer | View shared expense details and per-user split breakdown. |
| `PATCH` | `/shared-expenses/:id` | Bearer | Edit shared expense & recompute splits. |
| `DELETE` | `/shared-expenses/:id` | Bearer | Soft-delete shared expense. |
| `GET` | `/trips/:tripId/balances` | Bearer | Compute net balance per participant (`paidPaise`, `owedSharePaise`, `settledNetPaise`, `netBalancePaise`) + **simplified minimum-transaction settlement suggestions**. |
| `GET` | `/balances/partners` | Bearer | Aggregated net balances across all 1-on-1 partner expenses & trips with each co-participant. |
| `GET` | `/settlements` | Bearer | Paginated settlement history (`tripId`, `counterpartyId`). |
| `POST` | `/settlements` | Bearer | Record a settlement payment (`fromUserId`, `toUserId`, `amountPaise`, `tripId`, `method`, `settledAt`). |
| `DELETE` | `/settlements/:id` | Bearer | Soft-delete/void an erroneous settlement entry. |

**`POST /shared-expenses` Request Body (`percentage` split example)**:
```json
{
  "tripId": "674f10c...",
  "paidBy": "674f01a...",
  "title": "Calangute Beach Dinner",
  "categoryName": "Food & Dining",
  "totalAmountPaise": 240000,
  "splitType": "percentage",
  "splits": [
    { "userId": "674f01a...", "shareValue": 6000 },
    { "userId": "674f09d...", "shareValue": 4000 }
  ],
  "occurredAt": "2026-12-02T15:30:00.000Z"
}
```
*(Note: `shareValue` in `percentage` mode uses basis points where `6000` = `60.00%` and `4000` = `40.00%`, summing to `10000`.)*

**`GET /trips/:tripId/balances` Response**:
```json
{
  "success": true,
  "message": "Trip balances calculated",
  "data": {
    "tripId": "674f10c...",
    "totalTripSpendPaise": 1250000,
    "memberBalances": [
      {
        "userId": "674f01a...",
        "name": "Aarav",
        "totalPaidPaise": 850000,
        "totalSharePaise": 625000,
        "netBalancePaise": 225000
      },
      {
        "userId": "674f09d...",
        "name": "Meera",
        "totalPaidPaise": 400000,
        "totalSharePaise": 625000,
        "netBalancePaise": -225000
      }
    ],
    "suggestedSettlements": [
      {
        "fromUserId": "674f09d...",
        "fromName": "Meera",
        "toUserId": "674f01a...",
        "toName": "Aarav",
        "amountPaise": 225000
      }
    ]
  }
}
```

---

## 3. Implemented `/api/v1` Route Index

- **Health**: `GET /health`
- **Auth & Users**: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/logout-all`, `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/password`
- **Categories**: `GET /categories`, `GET /categories/spending`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id`
- **Expenses & Incomes**: `GET /expenses`, `POST /expenses`, `GET /expenses/:id`, `PATCH /expenses/:id`, `DELETE /expenses/:id`, `GET /incomes`, `POST /incomes`
- **Dashboard Analytics**: `GET /analytics/dashboard?period=today|this_week|this_month|last_month|this_year|custom`
- **Budgets & Recurring**: `GET /budgets`, `POST /budgets`, `PATCH /budgets/:id`, `DELETE /budgets/:id`, `GET /budgets/monthly`, `PUT /budgets/monthly`, `GET /recurring-expenses`, `POST /recurring-expenses`, `POST /recurring-expenses/process`, `PATCH /recurring-expenses/:id`, `DELETE /recurring-expenses/:id`
- **Travel History & Activities**: `GET /trips/history`, `GET /trips`, `POST /trips`, `GET /trips/:tripId`, `PATCH /trips/:tripId`, `DELETE /trips/:tripId`, `GET /trips/:tripId/activities`, `POST /trips/:tripId/activities`, `PATCH /trips/:tripId/activities/:activityId`, `DELETE /trips/:tripId/activities/:activityId`, `GET /trips/:tripId/expenses`, `POST /trips/:tripId/expenses`, `POST /trips/:tripId/expenses/link`, `DELETE /trips/:tripId/expenses/:expenseId/unlink`
- **Shared Trips & Settlements**: `GET /shared-trips`, `POST /shared-trips`, `POST /shared-trips/join/:inviteToken`, `GET /shared-trips/:tripId`, `PATCH /shared-trips/:tripId`, `DELETE /shared-trips/:tripId`, `POST /shared-trips/:tripId/invite`, `POST /shared-trips/:tripId/invitations/respond`, `GET /shared-trips/:tripId/expenses`, `POST /shared-trips/:tripId/expenses`, `PATCH /shared-trips/:tripId/expenses/:expenseId`, `DELETE /shared-trips/:tripId/expenses/:expenseId`, `GET /shared-trips/:tripId/settlements`, `POST /shared-trips/:tripId/settlements`

---

## 4. Offline Sync & Reporting Extensions

- **Offline Idempotency**: `POST /api/v1/expenses` and `POST /api/v1/trips/:tripId/activities` accept `X-Idempotency-Key: <UUID>` (stored as `idempotencyKey`) to return the existing resource on duplicate offline retries without creating duplicates. See [offline-sync-architecture.md](offline-sync-architecture.md).
- **Reporting Periods**: `GET /api/v1/analytics/dashboard` supports `period=today|yesterday|this_week|last_week|this_month|last_month|this_year|custom` evaluated in `Asia/Kolkata` (Monday–Sunday weeks). See [currency-timezone-rules.md](currency-timezone-rules.md).
