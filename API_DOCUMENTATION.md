# 📡 my₹spend — REST API Documentation

- **Base URL (Local)**: `http://localhost:5000/api/v1` (configurable via `API_PREFIX`)
- **OpenAPI 3.1 Spec**: [docs/openapi.yaml](docs/openapi.yaml)
- **Swagger UI**: Not bundled in production Express (`swagger-ui-express` is not installed to avoid unnecessary runtime dependencies; use [docs/openapi.yaml](docs/openapi.yaml) with any OpenAPI 3.1 viewer).
- **Monetary Units**: All currency values use integer **paise** (`1 INR = 100 paise`).
- **Date & Timezone**: `Asia/Kolkata` (`IST`) unless user profile overrides `timezone`.

---

## 📦 Standardized Response & Error Format

### Success (`sendSuccess` / `sendCreated`)
```json
{
  "success": true,
  "message": "Operation succeeded",
  "data": {},
  "meta": {}
}
```
(`meta` is included when pagination or extra summary metadata applies.)

### Error (`errorHandler.js`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      { "location": "body", "field": "amountPaise", "message": "Expected integer" }
    ]
  },
  "requestId": "req_a1b2c3d4"
}
```

| HTTP Status | Error Code | When Returned |
|---|---|---|
| `400` | `BAD_REQUEST` / `INVALID_ID` | Malformed JSON, invalid business state, or Mongoose `CastError` |
| `401` | `UNAUTHORIZED` / `TOKEN_EXPIRED` | Missing/invalid/expired JWT or revoked refresh token |
| `403` | `FORBIDDEN` | Insufficient ownership, membership, consent, or gender permission |
| `404` | `NOT_FOUND` | Resource does not exist or is soft-deleted |
| `409` | `CONFLICT` / `DUPLICATE_RESOURCE` | Duplicate email, category, symptom date, idempotency key, or overlap |
| `422` | `VALIDATION_ERROR` | Zod `.strict()` schema or Mongoose validation failure |
| `429` | `RATE_LIMIT_EXCEEDED` | Rate limiter threshold exceeded |
| `500` | `INTERNAL_SERVER_ERROR` | Unhandled server error (`stack` omitted in `production`) |
| `503` | `SERVICE_UNAVAILABLE` | `/health` when MongoDB is disconnected |

---

## 🔐 Authentication Mechanism

- **Access Token**: Short-lived `HS256` JWT (`15m` default) passed in `Authorization: Bearer <token>`. Kept in memory on the web client.
- **Refresh Token**: `30d` default `HS256` JWT stored SHA-256 hashed in MongoDB (`RefreshToken`), issued in an `HttpOnly`, `SameSite=Lax`, `Path=/api/v1/auth` cookie (`Secure` in production). Web JSON responses omit `refreshToken` unless `X-Client-Type: mobile` header is sent.
- **Rotation & Reuse Detection**: `POST /auth/refresh` atomically revokes the presented token and issues a replacement in the same `familyId`. Reusing a revoked token revokes the entire `familyId`.

---

## 1. Health (`/api/v1/health`)

| Method | Path | Auth | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Database & process health probe | `200`, `503` |

---

## 2. Authentication (`/api/v1/auth`)

| Method | Path | Auth & Rate Limit | Request Body (Zod `.strict()`) | Status Codes |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public, `authRateLimiter` (20/15m) | `{ name (2–80), email, password (8–72, upper+lower+digit), gender? ('female'\|'male'), timezone? }` | `201`, `409`, `422`, `429` |
| `POST` | `/api/v1/auth/login` | Public, `authRateLimiter` (20/15m) | `{ email, password (1–72) }` | `200`, `401`, `422`, `429` |
| `POST` | `/api/v1/auth/refresh` | `HttpOnly` cookie or `body.refreshToken`, `refreshRateLimiter` (60/15m) | Optional `{ refreshToken }` | `200`, `401`, `429` |
| `POST` | `/api/v1/auth/logout` | Cookie or `body.refreshToken` | Optional `{ refreshToken }` (revokes current token family & clears cookie) | `200` |
| `POST` | `/api/v1/auth/logout-all` | Bearer JWT, `authRateLimiter` | None (increments `tokenVersion` & revokes all user refresh tokens) | `200`, `401`, `429` |

**Example `POST /api/v1/auth/login` Response (`200`)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "<jwt-access-token>",
    "user": {
      "id": "665f1a2b3c4d5e6f7a8b9c0d",
      "name": "Aarav Sharma",
      "email": "aarav@example.com",
      "gender": "male",
      "defaultCurrency": "INR",
      "timezone": "Asia/Kolkata"
    }
  }
}
```

---

## 3. User Profile (`/api/v1/users`)

All endpoints require `Authorization: Bearer <token>`.

| Method | Path | Rate Limit | Request Body / Rules | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/users/me` | `apiRateLimiter` | Returns active authenticated user profile | `200`, `401`, `404` |
| `PATCH` | `/api/v1/users/me` | `apiRateLimiter` | `{ name?, avatarUrl? (http/https\|null), timezone?, gender? ('female'\|'male') }` (min 1 field) | `200`, `401`, `422` |
| `PATCH` | `/api/v1/users/me/password` | `authRateLimiter` (20/15m) | `{ currentPassword, newPassword }` (`newPassword !== currentPassword`); increments `tokenVersion` & rotates session | `200`, `401`, `422`, `429` |

---

## 4. Categories (`/api/v1/categories`)

All endpoints require Bearer JWT and scope strictly to `req.user.id`.

| Method | Path | Params / Query / Body | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/categories` | Query: `type?` (`income`\|`expense`\|`both`), `includeArchived?` | List user categories (auto-seeds 13 expense + 5 income defaults) | `200`, `401`, `422` |
| `GET` | `/api/v1/categories/spending` | Query: `period?`, `startDate?`, `endDate?` | Category-wise spending summary in integer paise | `200`, `401`, `422` |
| `POST` | `/api/v1/categories` | Body: `{ name, type?, icon?, color? }` | Create custom category | `201`, `401`, `409`, `422` |
| `PATCH` | `/api/v1/categories/:id` | Param: `id`; Body: `{ name?, icon?, color?, isArchived? }` | Edit custom category (default categories protected) | `200`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/categories/:id` | Param: `id`; Query/Body: `reassignToCategoryId?` | Delete custom category; requires reassignment if referenced by expenses | `200`, `400`, `401`, `403`, `404`, `422` |

---

## 5. Expenses (`/api/v1/expenses`)

All endpoints require Bearer JWT. Private expenses require `createdBy === req.user.id`; shared trip expenses require active trip membership (and delete requires creator or trip owner).

| Method | Path | Params / Query / Body | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/expenses` | Query: `page`, `limit` (1–100), `search`, `categoryId`, `paymentMethod`, `startDate`, `endDate`, `sharedTripId`, `sortBy`, `sortOrder` | Paginated expenses list with IST boundary filtering | `200`, `401`, `403`, `422` |
| `POST` | `/api/v1/expenses` | Body: `{ title, amountPaise (>0), categoryId, expenseDate, paymentMethod, description?, notes?, tripId?, sharedTripId? }` | Create private or trip-linked expense | `201`, `400`, `401`, `403`, `422` |
| `GET` | `/api/v1/expenses/:id` | Param: `id` | Get single expense detail | `200`, `401`, `403`, `404`, `422` |
| `PATCH` | `/api/v1/expenses/:id` | Param: `id`; Body: partial expense fields (min 1) | Update expense | `200`, `400`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/expenses/:id` | Param: `id` | Soft-delete expense | `200`, `401`, `403`, `404`, `422` |

---

## 6. Income (`/api/v1/incomes`)

All endpoints require Bearer JWT and scope to `createdBy === req.user.id`.

| Method | Path | Params / Body | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/incomes` | — | List user incomes | `200`, `401` |
| `POST` | `/api/v1/incomes` | `{ title, amountPaise (>0), categoryId, incomeDate, notes? }` | Record income | `201`, `400`, `401`, `422` |
| `PATCH` | `/api/v1/incomes/:id` | Param: `id`; partial income body | Update income | `200`, `401`, `404`, `422` |
| `DELETE` | `/api/v1/incomes/:id` | Param: `id` | Soft-delete income | `200`, `401`, `404`, `422` |

---

## 7. Budgets (`/api/v1/budgets`)

All endpoints require Bearer JWT and scope to `userId === req.user.id`.

| Method | Path | Params / Body | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/budgets` | — | List budgets with live spent paise & utilization % | `200`, `401` |
| `POST` | `/api/v1/budgets` | `{ name, limitPaise (>0), categoryId?, period?, alertThresholdPercent? (1–100) }` | Create category or overall budget | `201`, `401`, `409`, `422` |
| `GET` | `/api/v1/budgets/monthly` | — | Get monthly overall budget | `200`, `401` |
| `PUT` | `/api/v1/budgets/monthly` | `{ limitPaise (>0), name?, alertThresholdPercent? }` | Upsert monthly overall budget | `200`, `401`, `422` |
| `PATCH` | `/api/v1/budgets/:id` | Param: `id`; partial budget body | Update budget | `200`, `401`, `404`, `422` |
| `DELETE` | `/api/v1/budgets/:id` | Param: `id` | Delete budget | `200`, `401`, `404`, `422` |

---

## 8. Recurring Expenses (`/api/v1/recurring-expenses`)

All endpoints require Bearer JWT and scope to `userId === req.user.id`.

| Method | Path | Params / Body | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/recurring-expenses` | — | List active recurring rules | `200`, `401` |
| `POST` | `/api/v1/recurring-expenses` | `{ title, amountPaise, categoryId, frequency, startDate, endDate?, paymentMethod?, description?, notes? }` | Create recurring expense rule | `201`, `400`, `401`, `422` |
| `POST` | `/api/v1/recurring-expenses/process` | — | Trigger due recurring expense generation for current user | `200`, `401` |
| `PATCH` | `/api/v1/recurring-expenses/:id` | Param: `id`; partial recurring rule | Update recurring rule | `200`, `401`, `404`, `422` |
| `DELETE` | `/api/v1/recurring-expenses/:id` | Param: `id` | Soft-delete recurring rule | `200`, `401`, `404`, `422` |

---

## 9. Dashboard & Financial Reports (`/api/v1/analytics`)

| Method | Path | Auth | Query Parameters | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/v1/analytics/dashboard` | Bearer JWT | `period` (`today`\|`this_week`\|`this_month`\|`last_month`\|`this_year`\|`custom`), `startDate?`, `endDate?` | `200`, `401`, `422` |

---

## 10. Partner Money Manager & Notifications (`/api/v1/partner-money`)

All endpoints require Bearer JWT and `partnerMoneyRateLimiter` (120/15m). Transfers require an active `PartnerConnection` or shared trip. Only `senderId` may edit, delete, or cancel; both `senderId` and `receiverId` may view and record repayments.

| Method | Path | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/v1/partner-money/partners` | List connected partners | `200`, `401` |
| `POST` | `/api/v1/partner-money/partners/connect` | Connect partner by `{ email }` | `200`/`201`, `400`, `401`, `404`, `422` |
| `GET` | `/api/v1/partner-money/dashboard` | Combined summary, partners, transfers, outstanding & notifications | `200`, `401`, `422` |
| `GET` | `/api/v1/partner-money/summary` | Net balance summary in paise | `200`, `401` |
| `GET` | `/api/v1/partner-money/outstanding` | Open/partially-repaid transfers | `200`, `401` |
| `GET` | `/api/v1/partner-money/reports/monthly` | Query: `month`, `year` — historical monthly report | `200`, `401`, `422` |
| `GET` | `/api/v1/partner-money/reports/yearly` | Query: `year` — historical yearly report | `200`, `401`, `422` |
| `GET` | `/api/v1/partner-money/notifications` | List user notifications (partner money, shared intimacy/habits/menstrual) | `200`, `401` |
| `PATCH` | `/api/v1/partner-money/notifications/read-all` | Mark all user notifications read | `200`, `401` |
| `PATCH` | `/api/v1/partner-money/notifications/:notificationId/read` | Mark single notification read (`userId`-scoped) | `200`, `401`, `404`, `422` |
| `GET` | `/api/v1/partner-money/transfers` | List transfers with filters & pagination | `200`, `401`, `422` |
| `POST` | `/api/v1/partner-money/transfers` | Create Loan / Gift / Support transfer (`idempotencyKey` supported) | `201`, `401`, `403`, `409`, `422` |
| `GET` | `/api/v1/partner-money/transfers/:id` | Get transfer detail & repayments (`senderId`\|`receiverId`) | `200`, `401`, `403`, `404`, `422` |
| `PATCH` | `/api/v1/partner-money/transfers/:id` | Update transfer (`senderId` only) | `200`, `400`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/partner-money/transfers/:id` | Soft-delete transfer (`senderId` only) | `200`, `401`, `403`, `404`, `422` |
| `POST` | `/api/v1/partner-money/transfers/:id/cancel` | Cancel transfer (`senderId` only) | `200`, `400`, `401`, `403`, `404`, `422` |
| `GET` | `/api/v1/partner-money/transfers/:id/repayments` | List repayments for transfer (`senderId`\|`receiverId`) | `200`, `401`, `403`, `404`, `422` |
| `POST` | `/api/v1/partner-money/transfers/:id/repayments` | Record atomic repayment (`senderId`\|`receiverId`, `idempotencyKey` supported) | `201`, `400`, `401`, `403`, `404`, `409`, `422` |

---

## 11. Shared Trips, Shared Expenses & Settlements (`/api/v1/shared-trips`)

All endpoints require Bearer JWT. Trip access requires active `TripMember`; trip edit/delete and invite management require `trip.createdBy`.

| Method | Path | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/v1/shared-trips` | List user's shared trips | `200`, `401` |
| `POST` | `/api/v1/shared-trips` | Create shared trip | `201`, `401`, `422` |
| `POST` | `/api/v1/shared-trips/join` | Join via 4–6 digit code (`joinCodeRateLimiter` 15/15m) | `200`, `400`, `401`, `404`, `422`, `429` |
| `POST` | `/api/v1/shared-trips/join/:inviteToken` | Join via invitation token | `200`, `400`, `401`, `404`, `422` |
| `GET` | `/api/v1/shared-trips/:tripId` | Get trip dashboard, members, balances & summary | `200`, `401`, `403`, `404`, `422` |
| `PATCH` | `/api/v1/shared-trips/:tripId` | Update trip (`trip.createdBy` only) | `200`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/shared-trips/:tripId` | Soft-delete trip (`trip.createdBy` only) | `200`, `401`, `403`, `404`, `422` |
| `GET` | `/api/v1/shared-trips/:tripId/members` | List active & pending members | `200`, `401`, `403`, `404`, `422` |
| `POST` | `/api/v1/shared-trips/:tripId/invitations` | Generate hashed 6-digit invite code (`trip.createdBy` only) | `201`, `401`, `403`, `404`, `422` |
| `GET` | `/api/v1/shared-trips/:tripId/invitations/active` | Get active invitation metadata (`trip.createdBy` only) | `200`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/shared-trips/:tripId/invitations/:invitationId` | Revoke invitation (`trip.createdBy` only) | `200`, `401`, `403`, `404`, `422` |
| `POST` | `/api/v1/shared-trips/:tripId/invite` | Invite partner by email or generate invite link (`trip.createdBy` only) | `200`/`201`, `401`, `403`, `404`, `422` |
| `POST` | `/api/v1/shared-trips/:tripId/invitations/respond` | Accept or decline pending trip invitation | `200`, `401`, `404`, `422` |
| `GET` | `/api/v1/shared-trips/:tripId/expenses` | List shared expenses | `200`, `401`, `403`, `404`, `422` |
| `POST` | `/api/v1/shared-trips/:tripId/expenses` | Create shared expense (`contributions.max(50)`, `splits.max(50)`) | `201`, `400`, `401`, `403`, `422` |
| `PATCH` | `/api/v1/shared-trips/:tripId/expenses/:expenseId` | Update shared expense (creator or `trip.createdBy`) | `200`, `400`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/shared-trips/:tripId/expenses/:expenseId` | Soft-delete shared expense (creator or `trip.createdBy`) | `200`, `401`, `403`, `404`, `422` |
| `GET` | `/api/v1/shared-trips/:tripId/settlements` | List settlements & computed balances | `200`, `401`, `403`, `404`, `422` |
| `POST` | `/api/v1/shared-trips/:tripId/settlements` | Record settlement (`fromUserId`, `toUserId`, or `trip.createdBy` only) | `201`, `400`, `401`, `403`, `409`, `422` |

---

## 12. Our Little Secrets (`/api/v1/intimacy`)

All endpoints require Bearer JWT and `intimacyRateLimiter` (120/15m). Sensitive fields are AES-256-GCM encrypted at rest. Shared access requires an active `PartnerConnection` and mutual `IntimacyConsent`.

| Method | Path | Description | Status Codes |
|---|---|---|---|
| `POST` | `/api/v1/intimacy/records` | Create private or shared record | `201`, `401`, `403`, `422` |
| `GET` | `/api/v1/intimacy/records` | List own records (+ consented shared partner records) | `200`, `401`, `422` |
| `DELETE` | `/api/v1/intimacy/records` | Bulk delete all personal records (`ownerId: req.user.id`) | `200`, `401` |
| `GET` | `/api/v1/intimacy/records/:id` | Get single record (owner or consented shared partner) | `200`, `401`, `403`, `404`, `422` |
| `PATCH` | `/api/v1/intimacy/records/:id` | Update record (`ownerId` only) | `200`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/intimacy/records/:id` | Delete record (`ownerId` only) | `200`, `401`, `403`, `404`, `422` |
| `PATCH` | `/api/v1/intimacy/records/:id/sharing` | Toggle private/shared (`ownerId` + mutual consent) | `200`, `401`, `403`, `404`, `422` |
| `PATCH` | `/api/v1/intimacy/records/:id/review` | Submit partner review on shared record (`partnerId` + mutual consent) | `200`, `401`, `403`, `404`, `422` |
| `GET` | `/api/v1/intimacy/calendar` | Privacy-safe calendar view | `200`, `401`, `422` |
| `GET` | `/api/v1/intimacy/statistics` | Statistics (separates missing vs. `no_protection`) | `200`, `401`, `422` |
| `GET` | `/api/v1/intimacy/privacy` | Get consent & retention settings | `200`, `401` |
| `PATCH` | `/api/v1/intimacy/privacy/consent` | Update partner sharing consent & retention policy | `200`, `401`, `403`, `422` |
| `DELETE` | `/api/v1/intimacy/privacy/shared-records` | Purge own shared records (`ownerId: req.user.id`) | `200`, `401` |

---

## 13. Menstrual Cycle Tracker (`/api/v1/menstrual-tracker`)

All endpoints require Bearer JWT and `menstrualRateLimiter` (150/15m). Write operations (`POST`/`PATCH`/`DELETE`) return `403` for `male` users. Male users connected to a `female` partner receive a read-only view with private `notes` redacted.

| Method | Path | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/v1/menstrual-tracker/dashboard` | Cycle overview, predictions (`>=2` completed cycles), recent activity | `200`, `401` |
| `GET` | `/api/v1/menstrual-tracker/calendar` | Monthly calendar (`month`, `year`; private notes hidden) | `200`, `401`, `422` |
| `GET` | `/api/v1/menstrual-tracker/insights` | Cycle statistics & patterns | `200`, `401` |
| `GET` | `/api/v1/menstrual-tracker/periods` | Paginated period logs (notes redacted in read-only partner view) | `200`, `401`, `422` |
| `POST` | `/api/v1/menstrual-tracker/periods` | Log period (overlap-checked, female/owner only) | `201`, `401`, `403`, `409`, `422` |
| `GET` | `/api/v1/menstrual-tracker/periods/:id` | Get own period log by ID | `200`, `401`, `404`, `422` |
| `PATCH` | `/api/v1/menstrual-tracker/periods/:id` | Update period log (owner only) | `200`, `401`, `403`, `404`, `409`, `422` |
| `DELETE` | `/api/v1/menstrual-tracker/periods/:id` | Delete period log (owner only) | `200`, `401`, `403`, `404`, `422` |
| `GET` | `/api/v1/menstrual-tracker/symptoms` | List daily symptoms (notes redacted in read-only partner view) | `200`, `401`, `422` |
| `POST` | `/api/v1/menstrual-tracker/symptoms` | Log daily symptom (`date` unique per user, owner only) | `201`, `401`, `403`, `409`, `422` |
| `PATCH` | `/api/v1/menstrual-tracker/symptoms/:id` | Update symptom log (owner only) | `200`, `401`, `403`, `404`, `409`, `422` |
| `DELETE` | `/api/v1/menstrual-tracker/symptoms/:id` | Delete symptom log (owner only) | `200`, `401`, `403`, `404`, `422` |

---

## 14. Personal Habits (`/api/v1/personal-habits`)

All endpoints require Bearer JWT and `personalHabitRateLimiter` (120/15m). Notes are AES-256-GCM encrypted at rest. Private records are strictly `ownerId`-only; shared records are read-only for an active partner.

| Method | Path | Description | Status Codes |
|---|---|---|---|
| `POST` | `/api/v1/personal-habits/records` | Create private or shared habit record | `201`, `401`, `422` |
| `GET` | `/api/v1/personal-habits/records` | List records (`scope`: `all`\|`mine`\|`partner`, `IST` date filters) | `200`, `401`, `422` |
| `PATCH` | `/api/v1/personal-habits/records/:id` | Update record (`ownerId` only) | `200`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/v1/personal-habits/records/:id` | Soft-delete record (`ownerId` only) | `200`, `401`, `403`, `404`, `422` |
| `GET` | `/api/v1/personal-habits/statistics` | Habit statistics (`period`, `scope`, mood/time-of-day/monthly trends) | `200`, `401`, `422` |
