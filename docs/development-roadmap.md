# SpendWise — Phased Development Roadmap

## Phase Overview

```mermaid
flowchart LR
    P0["Phase 0<br/>Architecture & Docs<br/>(Current)"] --> P1["Phase 1<br/>Foundation, Auth &<br/>Mobile-First Shell"]
    P1 --> P2["Phase 2<br/>Categories, Daily<br/>Transactions & Analytics"]
    P2 --> P3["Phase 3<br/>Budgets &<br/>Spending Patterns"]
    P3 --> P4["Phase 4<br/>Trips, Activities &<br/>Shared Splits/Settlements"]
    P4 --> P5["Phase 5<br/>PWA, Service Worker &<br/>IndexedDB Offline Sync"]
    P5 --> P6["Phase 6<br/>Testing, Security<br/>Hardening & Release"]
```

---

## Phase 0: Architecture & Planning (Current Phase)
- **Objective**: Finalize technical architecture, MongoDB schemas, API contracts, security model, and delivery roadmap before writing application code.
- **Deliverables**:
  - `docs/architecture.md`
  - `docs/database-schema.md`
  - `docs/api-documentation.md`
  - `docs/development-roadmap.md`
- **Gate**: Explicit user review and approval required before starting Phase 1.

---

## Phase 1: Project Foundation, Authentication & Mobile-First App Shell
- **Objective**: Establish the decoupled `backend/` and `frontend/` workspaces, core infrastructure, dual-token JWT authentication, and responsive mobile-first navigation shell.
- **Backend Deliverables**:
  - Express app setup (`app.js`, `server.js`), Zod-validated `env` loader, MongoDB connection with graceful shutdown.
  - Shared utilities: `AppError` hierarchy, `apiResponse` envelopes, `asyncHandler`, `money` (integer paise helpers), `dateTz` (`Asia/Kolkata` boundary helpers).
  - Middlewares: `requestId`, `helmet`, `cors`, `rateLimiter`, `validate` (Zod), `authenticate` (JWT), `errorHandler`.
  - `User` and `RefreshToken` models + `authService` (`register`, `login`, `refresh` with rotation & reuse detection, `logout`, `logoutAll`) + `userService` (`getMe`, `updateMe`, `changePassword`).
  - Default category seeding hook on user registration.
- **Frontend Deliverables**:
  - Vite + React + Tailwind CSS + React Router + Zustand + Axios + Lucide React + React Hook Form setup.
  - Reusable UI primitives (`Button`, `Input`, `Select`, `Card`, `Modal` / `BottomSheet`, `MoneyDisplay`, `EmptyState`, `Toast`).
  - Mobile-first `AppLayout` (sticky top header, bottom tab bar on `< 768px`, collapsible sidebar on `>= 768px`).
  - Axios client with in-memory access token injection and single-flight silent refresh interceptor.
  - Auth screens (Register, Login, Profile/Settings) with protected route guards.
- **Exit Criteria**: Users can register, log in, stay authenticated across reloads via refresh cookie, update profile/timezone, and navigate the responsive mobile shell.

---

## Phase 2: Categories, Personal Transactions & Time-Series Analytics
- **Objective**: Deliver full daily income/expense management with pagination/filtering/sorting and accurate `Asia/Kolkata` weekly/monthly/yearly reporting.
- **Backend Deliverables**:
  - `Category` model, service, controller, routes (CRUD + soft-archive protection).
  - `Transaction` model, `queryBuilder` (pagination, whitelisted sorting, date/category/amount/search filters), `transactionService` (strict `userId` scoping + `clientDraftId` idempotency).
  - `analyticsService`: `/analytics/summary`, `/analytics/trends`, `/analytics/categories` using MongoDB `$dateTrunc` with `timezone: 'Asia/Kolkata'`.
- **Frontend Deliverables**:
  - Quick-add Transaction BottomSheet / Form (strict rupees-to-paise conversion, category picker, payment method chips: UPI/Cash/Card/Bank).
  - Transactions Ledger page with search, filter drawer, sort selector, and pagination/infinite-scroll.
  - Category Manager page (custom icons, colors, archive toggle).
  - Dashboard with INR KPI cards (Income, Expense, Net Savings) + Recharts Weekly/Monthly/Yearly Trend & Category Donut charts.
- **Exit Criteria**: Accurate IST-aligned weekly/monthly/yearly reports, zero floating-point errors, and verified user-level isolation across all endpoints.

---

## Phase 3: Budgets & Spending Patterns
- **Objective**: Enable users to set overall and per-category budgets and analyze behavioral spending patterns.
- **Backend Deliverables**:
  - `Budget` model, validator, service, controller, routes.
  - `/budgets/status` engine evaluating current IST week/month/year spend against `limitPaise` and computing `alertState` (`ok`, `warning`, `exceeded`).
  - `/analytics/spending-patterns` (day-of-week heat/bar distribution, payment method breakdown, month-over-month comparison).
- **Frontend Deliverables**:
  - Budgets page with progress bars, threshold badges (80% warning / 100% exceeded), and create/edit modals.
  - Dashboard "Budget Health" widget + Spending Patterns charts (Recharts).
- **Exit Criteria**: Real-time budget utilization updates immediately when transactions are created, edited, or deleted.

---

## Phase 4: Travel History, Trip Activities, Shared Expenses & Settlements
- **Objective**: Support complete solo & shared travel tracking, trip activities, multi-user expense splitting, and debt settlement simplification.
- **Backend Deliverables**:
  - `Trip` and `TripActivity` models + services with strict participant authorization (`owner` vs `member`) and invite-code join flow.
  - `splitCalculator.js` (integer paise arithmetic for `equal`, `exact`, `percentage`, and `shares` with deterministic remainder distribution).
  - `SharedExpense` and `Settlement` models + services + `/trips/:tripId/balances` & `/balances/partners` debt-simplification endpoints.
  - Combined personal + shared-share toggle in `analyticsService` (without double-counting).
- **Frontend Deliverables**:
  - Trips list (Planned, Ongoing, Completed) and Trip Detail view with tabs: **Overview**, **Activities** (itinerary timeline), **Shared Expenses**, and **Balances & Settle Up**.
  - Partner Invite / Join via invite code UI.
  - Interactive Split Builder (switch between Equal, Exact ₹, Percentage %, and Shares with live paise validation preview).
  - "Who owes whom" cards + 1-tap Settle Up modal.
- **Exit Criteria**: Two separate test accounts can share a trip, log mixed splits, view simplified settlements, record partial/full repayments, and verify zero-sum net balances.

---

## Phase 5: PWA Offline Support, Service Worker & IndexedDB Sync
- **Objective**: Make SpendWise installable and reliable offline during travel or poor network coverage.
- **Deliverables**:
  - `vite-plugin-pwa` manifest (app name, `theme_color`, `background_color`, maskable icons, `display: standalone`).
  - Workbox runtime caching strategy (precache app shell; `NetworkFirst` for safe `GET` reads; bypass cache for `/auth/*` and mutations).
  - IndexedDB (`idb`) `drafts` store (form autosave) and `syncOutbox` store (offline creation queue for transactions, trip activities, shared expenses).
  - `useOnlineStatus` + `syncService` auto-flush on reconnect using `X-Idempotency-Key` (`clientDraftId`), plus Offline Indicator Banner & Sync Conflict Drawer.
  - Install-to-Home-Screen prompt helper.
- **Exit Criteria**: App installs as a standalone PWA, loads offline, captures expense drafts in IndexedDB offline, and syncs cleanly without duplicates upon reconnect.

---

## Phase 6: Security Hardening, Testing & Production Readiness
- **Objective**: Verify correctness, security posture, and production deployability.
- **Deliverables**:
  - Backend unit & integration tests (Vitest/Jest + Supertest + `mongodb-memory-server`) covering `splitCalculator`, `dateTz` IST boundaries, auth token rotation/reuse detection, IDOR isolation, and idempotent offline sync.
  - Frontend component & utility tests (Vitest + React Testing Library) for rupees-to-paise formatting, split preview, and offline outbox behavior.
  - Production `Dockerfile` / deployment configuration, environment templates (`.env.example`), security header audit, and Lighthouse PWA audit (`>= 90` PWA & Accessibility scores).
- **Exit Criteria**: All automated tests pass, zero critical/high security findings, and production build + PWA manifest verified.
