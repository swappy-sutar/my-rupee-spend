# SpendWise — Core Architecture & Conflict Analysis

## 1. System Overview

**SpendWise** is a mobile-first Progressive Web Application (PWA) for **Personal Expense & Income Management**, **Travel History & Activity Tracking**, and **Shared Couple/Group Expense Splitting & Settlements**.

### 1.1 Technology Stack (Preserved)
- **Frontend**: React.js, Vite, JavaScript, Tailwind CSS, Lucide React, Zustand, Axios, React Router, Recharts, React Hook Form, Zod, plus `vite-plugin-pwa` & `idb` (IndexedDB).
- **Backend**: Node.js, Express.js (MVC + Service Layer), MongoDB, Mongoose, JWT (`jsonwebtoken`), `bcrypt`, Zod, `helmet`, `cors`, `express-rate-limit`, `morgan`.

### 1.2 High-Level Layered Architecture

```mermaid
flowchart TB
    subgraph Client["Offline-First PWA Client (React + Vite)"]
        UI["Pages & Reusable Components"]
        Store["Zustand Stores + Sync Store"]
        IDB["IndexedDB (PendingExpenses, PendingActivities, SyncQueue, SyncMetadata)"]
        Axios["Axios Client (In-Memory JWT + Refresh Queue + Idempotency Key)"]
        SW["Service Worker (Workbox App Shell + Safe GET Cache)"]
    end

    subgraph Server["Express MVC + Service Layer (/api/v1)"]
        MW["Helmet, CORS, Rate Limit, RequestID, Auth, Zod Validate"]
        Ctrl["Thin Controllers"]
        Svc["Service Layer (Expense, SharedSplit, Travel, Analytics, Budget, Recurring)"]
        Model["Mongoose Models (Unified Expense, Trip, TripActivity, SharedTrip, TripMember, Settlement, AuditLog)"]
    end

    Mongo[("MongoDB Atlas (UTC Timestamps, Integer Paise)")]

    UI --> Store
    Store --> Axios
    Store --> IDB
    Axios -->|HTTPS + X-Idempotency-Key| MW
    SW -.-> UI
    MW --> Ctrl --> Svc --> Model --> Mongo
```

---

## 2. Repository Audit & Architectural Conflicts Identified

Inspecting `server/src/models/` and `server/src/services/` revealed **5 concrete conflicts** between the current codebase and the target unified architecture:

| # | Current State in Repo | Target Unified Architecture | Proposed Resolution |
| :--- | :--- | :--- | :--- |
| **1** | Three separate transaction models: `Expense.js`, `Income.js`, and `SharedExpense.js`. | **One central unified `Expense` (Transaction) model** supporting `transactionType` (`EXPENSE \| INCOME`), personal, solo trip, and shared trip expenses. | Consolidate `Income` and `SharedExpense` into `Expense` with `transactionType`, `paidBy`, `contributions[]`, `splitType`, `splits[]`, `isRefund`, and `idempotencyKey`. Migrate existing docs via a one-time script and keep `/incomes` & `/shared-trips/:tripId/expenses` route aliases delegating to the unified service. |
| **2** | `Trip.js` (personal/solo trips) and `SharedTrip.js` + `TripMember.js` (shared trips) coexist. | Clear separation between personal `Trip` (`tripId`) and collaborative `SharedTrip` (`sharedTripId`) with `TripMember`. | Keep `Trip` for personal travel history and `SharedTrip` + `TripMember` for collaborative couple/group trips. Unified `Expense` references `tripId` (optional) and `sharedTripId` (optional, mutually exclusive). |
| **3** | `TripActivity.js` uses lowercase `activityType` enum without `TRANSPORT` (`['visited_place', ..., 'other']`). | Uppercase enum `['VISITED_PLACE', 'FOOD_STOP', 'PETROL_STOP', 'HOTEL_STAY', 'SHOPPING', 'TRANSPORT', 'OTHER']` + `userId`, `description`, `imageUrl`. | Standardize `TripActivity` enum to uppercase with `TRANSPORT` added, and migrate existing lowercase values. |
| **4** | `dateTz.js` `getReportingPeriodRange` supports `today`, `this_week`, `this_month`, `last_month`, `this_year`, `custom`. | Also requires `yesterday` and `last_week` (Monday–Sunday in `Asia/Kolkata`). | Extend `getReportingPeriodRange` and `analyticsValidator.js` to support `yesterday` and `last_week`. |
| **5** | `vite-plugin-pwa`, Service Worker, and IndexedDB offline sync are not yet wired in `client/`. | Full offline-first PWA with `PendingExpenses`, `PendingActivities`, `SyncQueue`, `SyncMetadata`, and `idempotencyKey` deduplication. | Add `vite-plugin-pwa`, `idb` wrapper, sparse unique `(userId, idempotencyKey)` index on `Expense`, and foreground + background sync worker. |

---

## 3. Service-Layer Responsibilities

| Service | Owned Responsibilities |
| :--- | :--- |
| `authService` | Registration, `bcrypt` hashing, dual-token JWT + `RefreshToken` rotation/reuse detection, profile & password updates. |
| `categoryService` | Per-user default category seeding (13 expense + 5 income), custom CRUD, safe deletion with reassignment. |
| `expenseService` | Unified `Expense` CRUD (`EXPENSE \| INCOME`), `idempotencyKey` deduplication, ownership & shared-trip membership checks, pagination/filtering/sorting. |
| `sharedTripService` | `SharedTrip` & `TripMember` lifecycle, email & token invites, delegating balance/split math to `splitCalculator`, idempotent `Settlement` recording, `AuditLog` writes. |
| `tripService` | Personal `Trip` CRUD, odometer distance math, `TripActivity` timeline CRUD, travel analytics, safe trip deletion (unlinks `Expense.tripId` without deleting financial records). |
| `analyticsService` | Unified MongoDB aggregation pipelines on `Expense` for daily/weekly/monthly/yearly totals, personal vs. shared obligation separation, category breakdowns, and savings. |
| `budgetService` | Overall & category budgets evaluated in `Asia/Kolkata` against unified `Expense` (`transactionType: 'EXPENSE'`). |
| `recurringService` / `recurringExpenseJob` | Scheduled recurring generation using `occurrenceKey` idempotency on unified `Expense`. |

---

## 4. Phased Implementation Roadmap (Next Phases)

1. **Phase A — Unified `Expense` Convergence & Migration**: Unify `Income` + `SharedExpense` + `Expense` into central `Expense` model, add `idempotencyKey` index, update `analyticsService` & `sharedTripService`, and keep backward-compatible API routes.
2. **Phase B — Travel & Timezone Enhancements**: Update `TripActivity` enum (`TRANSPORT`, uppercase types) and extend `dateTz.js` with `yesterday` and `last_week` + unit tests.
3. **Phase C — Offline-First PWA & Sync**: Configure `vite-plugin-pwa` (Workbox), create IndexedDB (`PendingExpenses`, `PendingActivities`, `SyncQueue`, `SyncMetadata`), implement `syncManager` with foreground retry fallback and conflict UI.
4. **Phase D — Live MongoDB Atlas Verification & E2E**: Run full integration + E2E tests against MongoDB Atlas M10+ replica set.
