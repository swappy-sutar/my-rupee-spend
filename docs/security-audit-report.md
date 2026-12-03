# SpendWise — Production Readiness & Security Audit Report

**Audit Date**: 2026-12-03  
**Overall Verdict**: **Conditionally Ready for Staging — Not Yet Cleared for Live Production**  
*(All code-level critical issues identified during the audit were fixed and all 23 automated backend tests, ESLint, and Vite production build pass; however, live MongoDB/Atlas integration testing and E2E browser testing have not yet been executed in this environment because no `mongod` server is running locally.)*

---

## 1. Backend Security Audit

| Control | Status | Implementation & Notes |
| :--- | :--- | :--- |
| **JWT Authentication** | Verified | Short-lived access tokens (`15m`) verified in `authMiddleware.js`; `tokenVersion` checked against active DB user on every request. |
| **Refresh Token Security** | Verified | `HttpOnly`, `SameSite` (`lax` dev / `strict` prod), `Secure` (prod) cookies scoped to `/api/v1/auth`; SHA-256 hashed in `refresh_tokens`; rotation + family-wide revocation on token reuse. |
| **Password Hashing** | Verified | `bcrypt` (cost 12 in dev/prod); `passwordHash` has `select: false` and is stripped in `User.toJSON()`. |
| **Input Validation** | Verified | Strict Zod schemas (`.strict()`) reject unknown/mass-assignment fields on all write and query endpoints. |
| **NoSQL Injection Protection** | Verified | `mongoose.set('sanitizeFilter', true)` enabled in `db.js`; regex searches escaped via `escapeRegex()`. |
| **Rate Limiting** | Verified | `express-rate-limit` (`apiRateLimiter`: 300 req / 15m; `authRateLimiter`: 20 req / 15m). |
| **CORS & Helmet** | Verified | `helmet()` enabled; `corsOptions` enforces `CLIENT_URL` origin allowlist with `credentials: true`. |
| **Ownership & Data Isolation** | Verified | Personal resources scoped by `req.user.id`; private expenses return `403` to other users; shared trips & expenses enforce active `TripMember`/`Trip.participants` membership; client `userId`/`createdBy` inputs rejected/ignored. |
| **File Uploads** | N/A | Binary file upload endpoints are not enabled; photo references are validated as `http://` or `https://` URLs. |

---

## 2. Issues Found & Fixed During Audit

1. **CRITICAL — MongoDB `$match` String-to-ObjectId Casting in `expenseService.listExpenses`**:
   - **Finding**: `Expense.aggregate([{ $match: filter }, ...])` received raw string `userId`, `categoryId`, `tripId`, and `sharedTripId` values. Unlike `Expense.find()`, MongoDB aggregation `$match` does not auto-cast strings to `ObjectId`, which would return `0` for `filteredTotalPaise` against a real MongoDB database.
   - **Fix**: Updated `expenseService.js` to convert all IDs in `filter` via `mongoose.Types.ObjectId` before running both `find()` and `aggregate()`.
2. **PERFORMANCE — N+1 Queries in `tripService.listTrips` & `sharedTripService.listUserSharedTrips`**:
   - **Finding**: Listing trips executed per-trip `Expense.find` / `TripActivity.countDocuments` / `TripMember.find` / `SharedExpense.find` / `Settlement.find` calls inside loops ($O(N)$ queries per page).
   - **Fix**: Replaced per-trip queries with batched `$in: tripIds` queries in both services.
3. **PERFORMANCE — Frontend Bundle > 500 kB Warning**:
   - **Finding**: Initial `vite build` produced a single `1,029.66 kB` JS bundle.
   - **Fix**: Added route-level `React.lazy` + `Suspense` in `AppRoutes.jsx` and `manualChunks` (`react-vendor`, `charts`, `icons`) in `vite.config.js`. Entry JS dropped to `74.54 kB` (`27.35 kB` gzip) with zero chunk size warnings.

---

## 3. Financial & Functional Verification

- **Integer Paise Arithmetic**: Verified across Expenses, Incomes, Budgets, Analytics, and Shared Splits (Hamilton largest-remainder + deterministic remainder allocation).
- **Timezone Boundaries (`Asia/Kolkata`)**: Verified for reporting periods (`today`, `this_week`, `this_month`, `last_month`, `this_year`, `custom`), expense date filtering, and recurring month-end/leap-year clamping.
- **Test Execution (`npm --prefix server test`)**: **23/23 tests passed** across 7 suites (`auth`, `expense`, `category`, `analytics`, `trip`, `sharedTrip`, `budgetRecurring`), `0` failures, `0` skipped.
- **Lint & Build**: `npm run lint` (`eslint .` + `node --check`) and `npm run build:client` (`vite build`) exited with code `0`.

---

## 4. Remaining Risks & Pre-Launch Action Items

1. **Live MongoDB / Atlas Integration Not Yet Executed**: Local `127.0.0.1:27017` is not running on this machine, so all 23 automated tests ran against in-memory mocked Mongoose models. **Action**: Run smoke & integration tests against a real MongoDB Atlas M10+ replica set before production launch to verify all Mongoose indexes, `$dateToString` aggregations, and ACID transactions.
2. **Dependency Vulnerability Audit**: Earlier `npm install` outputs reported `4` vulnerabilities in `server` (`3 high, 1 critical`) and `1 high` in `client` (primarily in transitive/dev dependencies such as `recharts` / `eslint`). **Action**: Run `npm audit` in both packages and upgrade/patch runtime dependencies prior to launch.
3. **Frontend Component & E2E Tests**: Frontend verification currently covers ESLint and production bundling; no automated Playwright/RTL UI tests exist yet.
4. **PWA Offline Sync (Phase 5)**: Service Worker precaching and IndexedDB offline outbox sync are documented in `docs/architecture.md` and `docs/development-roadmap.md` but not yet implemented if offline mobile usage is required for v1.0.
