# SpendWise — MongoDB Database Schema & Relationships

## 1. Schema Design Principles

1. **Integer Paise Everywhere**: Every monetary field ends with `Paise` (e.g., `amountPaise`, `limitPaise`, `estimatedCostPaise`) and is stored as a MongoDB `Number` validated as an integer (`Number.isInteger`). Zero floating-point amounts are stored.
2. **UTC Timestamps**: All `Date` fields are stored in UTC. Reporting and budget boundaries translate `Asia/Kolkata` (or `user.timezone`) into UTC ranges or use MongoDB timezone-aware aggregation operators.
3. **User-Level Isolation**: Personal collections (`categories`, `transactions`, `budgets`, `refresh_tokens`) index `userId` as the leading key on compound indexes. Collaborative collections (`trips`, `trip_activities`, `shared_expenses`, `settlements`) anchor access through `Trip.participants`.
4. **Offline Sync Idempotency**: Mutable user-created documents (`transactions`, `trip_activities`, `shared_expenses`, `settlements`) include an optional `clientDraftId` with a sparse unique index to prevent duplicate records when offline queues retry.

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "owns sessions"
    USERS ||--o{ CATEGORIES : "creates custom"
    USERS ||--o{ TRANSACTIONS : "logs personal"
    USERS ||--o{ BUDGETS : "configures"
    USERS ||--o{ TRIPS : "owns or participates"

    CATEGORIES ||--o{ TRANSACTIONS : "classifies"
    CATEGORIES ||--o{ BUDGETS : "scoped to"
    CATEGORIES ||--o{ SHARED_EXPENSES : "classifies"

    TRIPS ||--o{ TRIP_ACTIVITIES : "contains"
    TRIPS ||--o{ SHARED_EXPENSES : "tracks"
    TRIPS ||--o{ SETTLEMENTS : "settles balances"
    TRIPS ||--o{ TRANSACTIONS : "optional solo trip link"

    TRIP_ACTIVITIES ||--o| SHARED_EXPENSES : "optional expense link"
    USERS ||--o{ SHARED_EXPENSES : "pays / splits"
    USERS ||--o{ SETTLEMENTS : "sends / receives"
```

---

## 3. Collection Specifications

### 3.1 `users` (`User`)

Stores registered user profiles, preferences, and security state.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `name` | `String` | Required, trim, 2–80 chars | Display name |
| `email` | `String` | Required, unique, lowercase, trim | Used for login & trip invites |
| `passwordHash` | `String` | Required, `select: false` | bcrypt hash (12 rounds) |
| `avatarUrl` | `String` | Optional, default `null` | Profile image URL |
| `defaultCurrency` | `String` | Enum `['INR']`, default `'INR'` | Extensible later |
| `timezone` | `String` | Default `'Asia/Kolkata'` | Used for calendar rollups |
| `tokenVersion` | `Number` | Integer, default `0` | Incremented on password reset / global logout |
| `isActive` | `Boolean` | Default `true` | Soft account deactivation |
| `createdAt` | `Date` | Auto (UTC) | Mongoose `timestamps: true` |
| `updatedAt` | `Date` | Auto (UTC) | Mongoose `timestamps: true` |

**Indexes**:
- `{ email: 1 }` (`unique: true`)

---

### 3.2 `refresh_tokens` (`RefreshToken`)

Tracks active refresh token families for secure token rotation and replay detection.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `userId` | `ObjectId` | Ref `User`, required | Owner |
| `tokenHash` | `String` | Required, unique | SHA-256 hash of opaque/JWT refresh token |
| `familyId` | `String` | Required | Groups rotated tokens per login session |
| `userAgent` | `String` | Optional | Device/browser info |
| `ipAddress` | `String` | Optional | Client IP on issuance |
| `isRevoked` | `Boolean` | Default `false` | Revoked on rotation, logout, or reuse detection |
| `expiresAt` | `Date` | Required (UTC) | TTL expiration |
| `createdAt` | `Date` | Auto (UTC) | |

**Indexes**:
- `{ tokenHash: 1 }` (`unique: true`)
- `{ userId: 1, familyId: 1 }`
- `{ expiresAt: 1 }` (`expireAfterSeconds: 0` TTL auto-cleanup)

---

### 3.3 `categories` (`Category`)

Supports both seeded default categories per user (or shared system defaults) and custom user categories. Cloning default categories per user on signup guarantees users can rename, recolor, or archive their own categories without affecting others.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `userId` | `ObjectId` | Ref `User`, required | Strict user isolation |
| `name` | `String` | Required, trim, 1–40 chars | e.g., `Food & Dining`, `Salary`, `Travel` |
| `slug` | `String` | Required, lowercase | Normalized identifier (`food-dining`) |
| `type` | `String` | Enum `['income', 'expense', 'both']`, required | Controls visibility in forms |
| `icon` | `String` | Default `'tag'` | Lucide icon key |
| `color` | `String` | Hex `#RRGGBB`, default `'#6366F1'` | Chart & badge color |
| `isDefault` | `Boolean` | Default `false` | True for seeded starter categories |
| `isArchived` | `Boolean` | Default `false` | Soft archive preserves historical transaction labels |
| `createdAt` | `Date` | Auto (UTC) | |
| `updatedAt` | `Date` | Auto (UTC) | |

**Indexes**:
- `{ userId: 1, slug: 1, type: 1 }` (`unique: true`)
- `{ userId: 1, isArchived: 1, type: 1 }`

---

### 3.4 `transactions` (`Transaction`)

Core personal ledger for daily income and expenses.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `userId` | `ObjectId` | Ref `User`, required | Strict user isolation |
| `type` | `String` | Enum `['income', 'expense']`, required | Cashflow direction |
| `amountPaise` | `Number` | Integer `>= 1`, required | Monetary value in paise |
| `categoryId` | `ObjectId` | Ref `Category`, required | Must belong to `userId` |
| `title` | `String` | Required, trim, 1–120 chars | Short description (`Metro Recharge`) |
| `notes` | `String` | Optional, max 500 chars | Additional context |
| `paymentMethod` | `String` | Enum `['upi', 'cash', 'card', 'bank_transfer', 'wallet', 'other']`, default `'upi'` | Indian payment context |
| `occurredAt` | `Date` | Required (UTC), default `Date.now` | Actual spend/income timestamp |
| `tripId` | `ObjectId` | Ref `Trip`, default `null` | Optional link for solo trip personal spend |
| `tags` | `[String]` | Max 10 tags, trimmed lowercase | Flexible filtering |
| `clientDraftId` | `String` | Optional, default `undefined` | Offline sync idempotency key |
| `isDeleted` | `Boolean` | Default `false` | Soft delete for safe undo/sync |
| `createdAt` | `Date` | Auto (UTC) | |
| `updatedAt` | `Date` | Auto (UTC) | |

**Indexes**:
- `{ userId: 1, isDeleted: 1, occurredAt: -1 }` — Primary paginated feed & time-series analytics
- `{ userId: 1, isDeleted: 1, categoryId: 1, occurredAt: -1 }` — Category & budget aggregation
- `{ userId: 1, isDeleted: 1, type: 1, occurredAt: -1 }` — Income vs expense filtering
- `{ userId: 1, clientDraftId: 1 }` (`unique: true, sparse: true`) — Idempotent offline sync

---

### 3.5 `budgets` (`Budget`)

Configurable spending limits (overall or per-category) for a rolling calendar period in `Asia/Kolkata`.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `userId` | `ObjectId` | Ref `User`, required | Strict user isolation |
| `name` | `String` | Required, trim, 1–80 chars | e.g., `Monthly Groceries` |
| `categoryId` | `ObjectId` | Ref `Category`, default `null` | `null` = overall spend budget; ObjectId = category-specific |
| `period` | `String` | Enum `['weekly', 'monthly', 'yearly']`, required | Evaluation window in user timezone |
| `limitPaise` | `Number` | Integer `>= 1`, required | Budget cap in paise |
| `alertThresholdPercent` | `Number` | Integer `1..100`, default `80` | Triggers warning status (`ok` / `warning` / `exceeded`) |
| `isActive` | `Boolean` | Default `true` | Pause/enable without deleting |
| `createdAt` | `Date` | Auto (UTC) | |
| `updatedAt` | `Date` | Auto (UTC) | |

**Indexes**:
- `{ userId: 1, isActive: 1, period: 1 }`
- `{ userId: 1, categoryId: 1, period: 1 }` (`unique: true`, partial filter `{ isActive: true }`) — Prevents duplicate active budgets for the same category & period.

---

### 3.6 `trips` (`Trip`)

Represents both solo travel history and shared trips with a partner or group.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `ownerId` | `ObjectId` | Ref `User`, required | Creator with admin rights |
| `title` | `String` | Required, trim, 2–120 chars | e.g., `Goa Weekend Getaway` |
| `destination` | `String` | Required, trim, 2–120 chars | City/region |
| `description` | `String` | Optional, max 1000 chars | Trip overview |
| `tripType` | `String` | Enum `['solo', 'shared']`, default `'solo'` | Shared unlocks partner invites & splits |
| `startDate` | `Date` | Required (UTC) | Trip start |
| `endDate` | `Date` | Required (UTC) | Must be `>= startDate` |
| `budgetPaise` | `Number` | Integer `>= 0`, default `0` | Optional trip budget target |
| `status` | `String` | Enum `['planned', 'ongoing', 'completed', 'cancelled']`, default `'planned'` | Lifecycle state |
| `participants` | `[ParticipantSubdoc]` | Required, min 1 (includes owner) | See subdocument below |
| `inviteCode` | `String` | Optional, unique sparse | Short join token for partner invite |
| `isDeleted` | `Boolean` | Default `false` | Soft delete |
| `createdAt` | `Date` | Auto (UTC) | |
| `updatedAt` | `Date` | Auto (UTC) | |

**`ParticipantSubdoc`**:
- `userId`: `ObjectId` (Ref `User`, required)
- `role`: `String` (`'owner' | 'member'`, required)
- `status`: `String` (`'active' | 'invited' | 'left'`, default `'active'`)
- `joinedAt`: `Date` (UTC)

**Indexes**:
- `{ 'participants.userId': 1, isDeleted: 1, startDate: -1 }` — Fast lookup of all trips a user belongs to
- `{ ownerId: 1, status: 1 }`
- `{ inviteCode: 1 }` (`unique: true, sparse: true`)

---

### 3.7 `trip_activities` (`TripActivity`)

Tracks itinerary events and activities associated with a trip.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `tripId` | `ObjectId` | Ref `Trip`, required | Parent trip |
| `createdBy` | `ObjectId` | Ref `User`, required | Participant who logged it |
| `title` | `String` | Required, trim, 1–120 chars | e.g., `Scuba Diving at Grande Island` |
| `category` | `String` | Enum `['transport', 'stay', 'food', 'sightseeing', 'shopping', 'other']`, default `'sightseeing'` | Activity classification |
| `scheduledAt` | `Date` | Required (UTC) | Activity date/time |
| `location` | `String` | Optional, max 160 chars | Venue / place name |
| `estimatedCostPaise` | `Number` | Integer `>= 0`, default `0` | Planned cost |
| `actualCostPaise` | `Number` | Integer `>= 0`, default `0` | Actual cost if not split or mirrored |
| `status` | `String` | Enum `['planned', 'completed', 'cancelled']`, default `'planned'` | Activity state |
| `notes` | `String` | Optional, max 500 chars | Booking refs, notes |
| `clientDraftId` | `String` | Optional | Offline sync idempotency |
| `isDeleted` | `Boolean` | Default `false` | |
| `createdAt` | `Date` | Auto (UTC) | |
| `updatedAt` | `Date` | Auto (UTC) | |

**Indexes**:
- `{ tripId: 1, isDeleted: 1, scheduledAt: 1 }`
- `{ createdBy: 1, clientDraftId: 1 }` (`unique: true, sparse: true`)

---

### 3.8 `shared_expenses` (`SharedExpense`)

Tracks shared expenses (typically inside a `Trip`, or between partners with `tripId: null`) along with exact integer-paise participant splits.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `tripId` | `ObjectId` | Ref `Trip`, default `null` | `null` supports direct 1-on-1 partner expenses outside trips |
| `activityId` | `ObjectId` | Ref `TripActivity`, default `null` | Optional link to a trip activity |
| `createdBy` | `ObjectId` | Ref `User`, required | Audit author |
| `paidBy` | `ObjectId` | Ref `User`, required | User who paid upfront |
| `title` | `String` | Required, trim, 1–120 chars | e.g., `Beach Shack Dinner` |
| `categoryName` | `String` | Default `'General'` | Shared label (avoids coupling to one user's private `Category` ID) |
| `totalAmountPaise` | `Number` | Integer `>= 1`, required | Total bill in paise |
| `splitType` | `String` | Enum `['equal', 'exact', 'percentage', 'shares']`, required | Split strategy |
| `splits` | `[SplitSubdoc]` | Required, min 1 | Must satisfy `sum(amountPaise) === totalAmountPaise` |
| `occurredAt` | `Date` | Required (UTC), default `Date.now` | Expense timestamp |
| `notes` | `String` | Optional, max 500 chars | |
| `clientDraftId` | `String` | Optional | Offline sync idempotency |
| `isDeleted` | `Boolean` | Default `false` | |
| `createdAt` | `Date` | Auto (UTC) | |
| `updatedAt` | `Date` | Auto (UTC) | |

**`SplitSubdoc`**:
- `userId`: `ObjectId` (Ref `User`, required)
- `shareValue`: `Number` (Optional — holds raw percentage basis points `0..10000` or integer shares weight)
- `amountPaise`: `Number` (Integer `>= 0`, required — final server-computed paise owed by this user)

**Indexes**:
- `{ tripId: 1, isDeleted: 1, occurredAt: -1 }`
- `{ 'splits.userId': 1, isDeleted: 1, occurredAt: -1 }`
- `{ paidBy: 1, isDeleted: 1, occurredAt: -1 }`
- `{ createdBy: 1, clientDraftId: 1 }` (`unique: true, sparse: true`)

---

### 3.9 `settlements` (`Settlement`)

Records real payments made between participants to clear balances in a shared trip or direct partner ledger.

| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | |
| `tripId` | `ObjectId` | Ref `Trip`, default `null` | Scope (`null` = direct partner settlement) |
| `fromUserId` | `ObjectId` | Ref `User`, required | Payer (debtor) |
| `toUserId` | `ObjectId` | Ref `User`, required | Receiver (creditor), must differ from `fromUserId` |
| `amountPaise` | `Number` | Integer `>= 1`, required | Settled amount in paise |
| `method` | `String` | Enum `['upi', 'cash', 'bank_transfer', 'other']`, default `'upi'` | Payment channel |
| `settledAt` | `Date` | Required (UTC), default `Date.now` | Repayment timestamp |
| `note` | `String` | Optional, max 300 chars | Reference / UPI UTR note |
| `createdBy` | `ObjectId` | Ref `User`, required | Must be `fromUserId`, `toUserId`, or trip `owner` |
| `clientDraftId` | `String` | Optional | Offline sync idempotency |
| `isDeleted` | `Boolean` | Default `false` | Soft delete |
| `createdAt` | `Date` | Auto (UTC) | |
| `updatedAt` | `Date` | Auto (UTC) | |

**Indexes**:
- `{ tripId: 1, isDeleted: 1, settledAt: -1 }`
- `{ fromUserId: 1, toUserId: 1, isDeleted: 1 }`
- `{ createdBy: 1, clientDraftId: 1 }` (`unique: true, sparse: true`)

---

## 4. Data Integrity & Ledger Rules

1. **No Floating-Point Drift**: Mongoose pre-validate hooks on `SharedExpense` assert `splits.reduce((s, x) => s + x.amountPaise, 0) === totalAmountPaise`.
2. **Preventing Category Deletion Orphans**: Categories are soft-archived (`isArchived: true`) rather than hard-deleted if referenced by existing transactions or budgets.
3. **Referential Scoping**: Before saving a `Transaction` or `Budget`, the service verifies `Category.findOne({ _id: categoryId, userId })` so a user cannot attach another user's category ID.
4. **Personal vs. Shared Ledger Separation**:
   - Personal `Transaction` tracks private income and expenses.
   - `SharedExpense` + `Settlement` tracks multi-user bills and repayments.
   - Analytics services can compute **Combined Personal Outflow** (`Personal Expense Transactions + User's SharedExpense Split Share`) on read without duplicating records across collections.

---

## 5. Unified Transaction & Offline Convergence (Target Schema Update)

- **Central `expenses` Collection**: Consolidates `Expense`, `Income`, and `SharedExpense` into one collection (`transactionType: 'EXPENSE' | 'INCOME'`, `paidBy`, `contributions[]`, `splitType`, `splits[]`, `isRefund`, `tripId`, `sharedTripId`, `idempotencyKey`, `occurrenceKey`) with indexes on `userId`, `transactionDate`, `categoryId`, `tripId`, `sharedTripId`, `paidBy`, `(userId, idempotencyKey)`, and `(userId, occurrenceKey)`. See [expense-transaction-design.md](expense-transaction-design.md).
- **`trip_activities` Enum Standardization**: `VISITED_PLACE`, `FOOD_STOP`, `PETROL_STOP`, `HOTEL_STAY`, `SHOPPING`, `TRANSPORT`, `OTHER`. See [travel-management-design.md](travel-management-design.md).
- **Recurring & Audit Collections**: `recurring_expenses` (`daily | weekly | monthly | yearly`, `nextRunAt`, `endDate`) and `audit_logs` (`sharedTripId`, `entityType`, `entityId`, `actorId`, `action`, `metadata`).
