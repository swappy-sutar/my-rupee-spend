<div align="center">

# 💸 my₹spend (`my-rupee-spend`)

### ✨ *Your Money. Your Journey.* ✨

**A full-stack personal & couple finance, shared trip, and private wellness Progressive Web App (PWA) built for Indian Rupee (`₹ INR`) precision with integer paise math and `Asia/Kolkata` (IST) reporting.**

![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.0.6-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.21.2-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208.9-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8.4-010101?logo=socketdotio&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4.6.7-3E67B1?logo=zod&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-5A0FC8?logo=pwa&logoColor=white)

[🚀 Quick Start](#-installation--setup) • [✨ Features](#-implemented-feature-modules) • [📡 API Docs](API_DOCUMENTATION.md) • [🔌 WebSockets](docs/WEBSOCKET_DOCUMENTATION.md) • [🏗️ Architecture](docs/ARCHITECTURE.md)

</div>

---

## 🎯 Key Capabilities & Target Users

- 👤 **Individuals**: Track daily expenses, income, custom categories, monthly/category budgets, recurring bills, financial analytics, and private wellness habits/cycle logs.
- 💑 **Couples & Partners**: Connect via email to manage partner loans/gifts/support with repayment tracking, consent-gated shared intimacy logs, read-only partner menstrual cycle awareness, and shared personal habits.
- ✈️ **Travel Groups**: Collaborate in real time on shared trips with 6-digit invite codes, invite links, unequal contributions, equal/percentage/fixed odd-paise-safe splits, and idempotent settlements.

---

## ✨ Implemented Feature Modules

| # | Module | Highlights |
|---|---|---|
| 1 | 🔐 **Authentication, Profile & Security** | Registration, login, `bcrypt` (`^6.0.0`) hashing, rotating `HttpOnly` refresh cookies (`SameSite=Lax` + reuse-detected family revocation), `15m` JWT access tokens (`HS256` with pinned issuer/audience/type), mobile/PWA `localStorage` session fallback, `logout` / `logout-all`, profile/timezone/gender updates, password change, and client-side App Lock & Intimacy Lock (4–6 digit PIN + WebAuthn biometrics). *(Forgot-password / email verification are not implemented.)* |
| 2 | 📊 **Financial Dashboard & Analytics** | MongoDB aggregation across 6 periods (`today`, `this_week`, `this_month`, `last_month`, `this_year`, `custom`) in `Asia/Kolkata` boundaries with 5 Recharts visualizations and month-over-month comparisons. |
| 3 | 🧾 **Expenses Management** | Full CRUD for private and shared-trip expenses, search, category/payment/IST-date filters, sorting, pagination, and offline outbox queuing. |
| 4 | 🏷️ **Categories Management** | Auto-seeded 13 expense + 5 income default categories per user, custom categories with Lucide icons/colors, spending summaries in integer paise, and safe deletion with expense reassignment. |
| 5 | 🎯 **Budgets & Recurring Expenses** | Overall monthly and per-category budgets with `80%` / `100%` alert thresholds, plus scheduled daily/weekly/monthly/yearly recurring job (`recurringExpenseJob.js`) using `occurrenceKey` idempotency. |
| 6 | 📈 **Financial Reports** | Dedicated reporting views and category/period breakdowns in `₹ INR` paise. |
| 7 | 🤝 **Partner Money Manager** | Partner connection by email, Loan / Gift / Support transfers, partial/full repayments with atomic balance guards, cancellation, monthly/yearly reports, and real-time Socket.IO notifications. |
| 8 | ✈️ **Shared Trips & Group Splits** | Trip CRUD, 6-digit hashed invite codes (`joinCodeRateLimiter`), invite links, deterministic odd-paise split allocation (`equal`, `percentage`, `fixed`), unequal contributions, refunds, and settlements (restricted to settlement participants or trip owner). |
| 9 | 💌 **Our Little Secrets (Intimacy Tracker)** | AES-256-GCM encrypted notes/products/custom fields at rest, private vs. shared visibility, mutual `IntimacyConsent` enforcement, partner reviews, privacy-safe calendar, statistics, bulk purge, and client-side lock screen. |
| 10 | 🌸 **Menstrual Cycle Tracker** | Dynamic cycle length & ovulation predictions (requiring `>= 2` completed cycles), period CRUD, overlap prevention, AES-256-GCM encrypted symptoms/moods/notes, and read-only male partner view (connected female partner only, with private notes redacted). |
| 11 | 🌿 **Personal Habits** | Private and partner-shared wellness session logs with AES-256-GCM encrypted notes, mood/time-of-day/duration/satisfaction tracking, and `Asia/Kolkata` statistics. |
| 12 | 🔔 **Real-Time Notifications, Offline PWA & UI/UX** | Socket.IO real-time sync, Notification Bell with deep links and smart reminders, Service Worker (`sw.js`) app-shell caching, user-isolated IndexedDB outbox with mutation coalescing, and Light/Dark/System themes. |

---

## 🛠️ Technology Stack

| Layer | Technologies & Versions (Verified) |
|---|---|
| 🎨 **Frontend** | React `18.3.1`, Vite `6.0.6`, React Router `7.1.1`, Zustand `5.0.2`, React Hook Form `7.54.2`, Tailwind CSS `3.4.17`, Lucide React `0.469.0`, Recharts `2.15.0`, Axios `1.7.9`, `socket.io-client` `4.8.4` (`ws@^8.23.0` override) |
| ⚙️ **Backend** | Node.js (ESM), Express `4.21.2`, Mongoose `8.9.5`, Socket.IO `4.8.4`, `jsonwebtoken` `9.0.2`, `bcrypt` `^6.0.0`, `helmet` `8.0.0`, `cors` `2.8.5`, `express-rate-limit` `7.5.0`, `cookie-parser` `1.4.7`, `morgan` `1.10.0` |
| 🛡️ **Validation** | Zod `^4.6.7` (both `server` and `client`) |
| 🗄️ **Database** | MongoDB (Mongoose ODM; optional replica-set transactions via `runInTransaction`) |
| 📲 **Offline & PWA** | Native Service Worker (`client/public/sw.js`), Web Manifest (`manifest.webmanifest`), IndexedDB (`myspend_offline_v1`) |
| 🧪 **Testing & Lint** | Node.js built-in test runner (`node --test`), Supertest `7.3.2`, ESLint `9.17.0`, `node --check` |

---

## 🏗️ Architecture Overview

> 📖 See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full request lifecycle, database, Socket.IO, and offline sync diagrams.

```text
📱 React + Vite PWA (client/)
  ├── 🌐 Axios (Bearer JWT + HttpOnly refresh cookie + IndexedDB cache/outbox)
  └── 🔌 Socket.IO Client (Bearer JWT handshake -> user:*, shared-trip:*, intimacy:* rooms)
        │
        ▼
⚡ Express 4 REST API + Socket.IO Server (server/src/)
  ├── 🛡️ Security Middleware: requestId -> Helmet (CSP) -> CORS -> JSON (1mb) -> apiRateLimiter
  ├── 🚦 Route Layer (/api/v1/*): authenticate -> route rate limiters -> Zod .strict() validate()
  ├── 🧠 Controller -> Service Layer (ownership/consent checks, AES-256-GCM crypto, paise math)
  └── 🗄️ Mongoose Models -> MongoDB + ⏰ Background Recurring Job (15m interval)
```

---

## 📁 Project Structure

```text
my-rupee-spend/
├── 🎨 client/                         # React + Vite PWA frontend
│   ├── public/                        # manifest.webmanifest, sw.js, PWA icons
│   ├── src/
│   │   ├── components/                # Feature modals, drawers, charts, security locks, UI primitives
│   │   ├── constants/                 # App, expense, intimacy, partnerMoney, personalHabit, trip constants
│   │   ├── layouts/                   # MainLayout (sidebar, header, bottom nav)
│   │   ├── modules/menstrual-tracker/ # Menstrual tracker pages, components, store, service, utils
│   │   ├── pages/                     # Route pages (Dashboard, Expenses, PartnerMoney, SharedTrips, Intimacy, Habits)
│   │   ├── routes/                    # AppRoutes.jsx, ProtectedRoute.jsx, GuestRoute.jsx
│   │   ├── services/                  # apiClient.js, socketClient.js, REST service modules
│   │   ├── store/                     # Zustand stores (auth, offlineSync, notifications, locks, features)
│   │   ├── utils/                     # offlineDb.js, appLock.js, dateUtils.js, formatCurrency.js, zodResolver.js
│   │   └── validation/                # Client Zod schemas
│   ├── .env.example
│   └── package.json
├── ⚙️ server/                         # Node.js + Express + Mongoose backend
│   ├── src/
│   │   ├── config/                    # env.js, cors.js, db.js
│   │   ├── constants/                 # appConstants, httpStatus, expense/menstrual/trip constants
│   │   ├── controllers/               # Express route handlers (13 controllers)
│   │   ├── jobs/                      # recurringExpenseJob.js
│   │   ├── middlewares/               # authMiddleware, validate, rateLimiter, errorHandler, notFound, requestId
│   │   ├── models/                    # Mongoose schemas (24 models)
│   │   ├── routes/                    # Express routers mounted at /api/v1
│   │   ├── services/                  # Business logic, BOLA/consent checks, aggregations
│   │   ├── socket/                    # socketServer.js (Socket.IO auth, rooms, event emitters)
│   │   ├── utils/                     # token.js, intimacyCrypto.js, menstrualCrypto.js, dateTz.js, splitCalculator.js
│   │   ├── validators/                # Zod .strict() request schemas (11 files)
│   │   ├── app.js                     # Express app setup
│   │   └── server.js                  # HTTP + Socket.IO bootstrap & recurring scheduler
│   ├── tests/                         # 10 Node test + Supertest suites (36 tests)
│   ├── .env.example
│   └── package.json
├── 📚 docs/                           # Architecture, WebSocket, OpenAPI 3.1, and design docs
├── 📡 API_DOCUMENTATION.md            # Complete REST API reference (102 endpoints)
├── 📄 README.md
└── 📦 package.json                    # Monorepo root scripts
```

---

## 🚀 Installation & Setup

### 📋 Prerequisites
- **Node.js** `v20+` (verified on `v20.20.2`) and `npm`
- **MongoDB** instance (local `mongod` or MongoDB Atlas URI)

### ⚡ Local Setup

```bash
# 1️⃣ Clone repository
git clone <your-repo-url>
cd my-rupee-spend

# 2️⃣ Install root, client, and server dependencies
npm run install:all

# 3️⃣ Configure environment variables
cp server/.env.example server/.env
cp client/.env.example client/.env
# Edit server/.env with your MONGODB_URI and strong random JWT/encryption secrets

# 4️⃣ Run backend (http://localhost:5000/api/v1) and frontend (http://localhost:5173)
npm run dev
```

---

## 🔑 Environment Variables

### ⚙️ Backend (`server/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `NODE_ENV` | Optional | `development` | `development` \| `test` \| `production` |
| `PORT` | Optional | `5000` | HTTP server port (`1`–`65535`) |
| `API_PREFIX` | Optional | `/api/v1` | REST API mount prefix |
| `MONGODB_URI` | **Required** | — | MongoDB connection string |
| `CLIENT_URL` | Optional | `http://localhost:5173` | Comma-separated allowed CORS & CSP origins |
| `JWT_ACCESS_SECRET` | **Required** | — | Signing secret for access JWTs (min `16` chars; use `>=32` random chars) |
| `JWT_REFRESH_SECRET` | **Required** | — | Signing secret for refresh JWTs (min `16` chars; use `>=32` random chars) |
| `JWT_ACCESS_EXPIRES_IN` | Optional | `15m` | Access token TTL (`15m`, `1h`, etc.) |
| `JWT_REFRESH_EXPIRES_IN` | Optional | `30d` | Refresh token TTL (`30d`, etc.) |
| `BCRYPT_SALT_ROUNDS` | Optional | `12` | `bcrypt` cost factor (`10`–`15`) |
| `DEFAULT_TIMEZONE` | Optional | `Asia/Kolkata` | Default user/reporting timezone |
| `DEFAULT_CURRENCY` | Optional | `INR` | Currency literal (`INR`) |
| `INTIMACY_ENCRYPTION_KEY` | **Required in prod** | Derived dev key | AES-256-GCM key for Intimacy & Personal Habit notes (`>=32` chars; 64-hex or 32-byte base64) |
| `MENSTRUAL_ENCRYPTION_KEY` | Optional (falls back to `INTIMACY_ENCRYPTION_KEY`) | Derived dev key | AES-256-GCM key for Menstrual period & symptom notes (`>=32` chars) |

### 🎨 Frontend (`client/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `VITE_API_BASE_URL` | Optional | `/api/v1` (prod) / `http://localhost:5000/api/v1` (dev) | Backend API base URL |
| `VITE_APP_NAME` | Optional | `my₹spend` | Display application name |
| `VITE_DEFAULT_TIMEZONE` | Optional | `Asia/Kolkata` | Client default timezone |
| `VITE_DEFAULT_CURRENCY` | Optional | `INR` | Client default currency |

---

## 💻 Available Commands

| Command | Description |
|---|---|
| `npm run install:all` | 📦 Install root, client, and server dependencies |
| `npm run dev` | 🔥 Run backend (`node --watch`) and Vite dev server concurrently |
| `npm run dev:server` | ⚙️ Run backend dev server only |
| `npm run dev:client` | 🎨 Run Vite frontend dev server only |
| `npm run build:client` | 🏗️ Build production frontend bundle into `client/dist/` |
| `npm run build:render` | 🚀 Install client devDeps, build client, install server prod deps |
| `npm start` | ▶️ Start production Express server (`node server/src/server.js`) |
| `npm --prefix server test` | 🧪 Run backend test suite (`node --test tests`) |
| `npm run lint` | 🧹 Run `eslint .` on client and `node --check` on server |

---

## 🛡️ Authentication & Security

- 🔐 **Password Hashing**: `bcrypt` (`^6.0.0`) with `BCRYPT_SALT_ROUNDS` (default `12`, max `72`-char password limit).
- 🔄 **Tokens & Rotation**: `15m` `HS256` access token + `30d` rotating refresh token stored SHA-256 hashed in `RefreshToken`, delivered via `HttpOnly`, `SameSite=Lax`, `Path=/api/v1/auth` cookie (`Secure` in production) with mobile/PWA `localStorage` fallback. Refresh rotation uses atomic `findOneAndUpdate` and revokes the entire `familyId` on reuse detection.
- 🚪 **Session Revocation**: `logout` revokes the active refresh token family; `logout-all` and `PATCH /users/me/password` increment `User.tokenVersion` and revoke all refresh tokens.
- 🔒 **Authorization & Encryption**: Ownership/consent/membership checks enforced on all routes; sensitive notes/symptoms/moods encrypted with AES-256-GCM (`12`-byte random IV + auth tag).
- 🧱 **HTTP Hardening**: Helmet with strict CSP (`frameAncestors: ["'none'"]`, `objectSrc: ["'none'"]`), CORS allowlist, `1mb` JSON limit, and tiered `express-rate-limit` limiters (`apiRateLimiter` 300/15m, `authRateLimiter` 20/15m, `refreshRateLimiter` 60/15m, `joinCodeRateLimiter` 15/15m, `intimacyRateLimiter` 120/15m, `menstrualRateLimiter` 150/15m, `partnerMoneyRateLimiter` 120/15m, `personalHabitRateLimiter` 120/15m).

---

## 🧪 Testing

- **Framework**: Node.js built-in test runner (`node --test`) + `supertest`.
- **Location**: `server/tests/` (`10` test suites, `36` tests covering Analytics, Auth, Budgets/Recurring, Categories, Expenses, Intimacy, Menstrual, Partner Money, Shared Trips, and Numeric Invites/Socket.IO).
- **Known Limitations**: Existing backend suites mock Mongoose models in-memory rather than running against a live `mongod` or `mongodb-memory-server` instance. No automated frontend unit or Playwright E2E suite is included in `client/package.json`.

---

## 🚀 Deployment Guidance

- 🌐 **Single-Origin Production**: Build the frontend (`npm run build:client`) and run `NODE_ENV=production npm start`. When `client/dist` exists in production, Express serves static assets and falls back non-`/api/` routes to `index.html`.
- 🔒 **HTTPS & Cookies**: Serve behind TLS/HTTPS in production so `Secure` cookies and WebCrypto (`crypto.subtle` / Service Worker / WebAuthn) function properly.
- 🔌 **CORS & WebSockets**: Set `CLIENT_URL` to your exact HTTPS origin(s) and ensure your reverse proxy forwards WebSocket upgrade headers for `/socket.io/`.

---

## 📚 Documentation Index

- 📡 [REST API Reference](API_DOCUMENTATION.md)
- 📜 [OpenAPI 3.1 Specification](docs/openapi.yaml)
- 🏗️ [System Architecture & Offline PWA](docs/ARCHITECTURE.md)
- 🔌 [WebSocket / Socket.IO Reference](docs/WEBSOCKET_DOCUMENTATION.md)

---

## 🔧 Troubleshooting & Contribution

- ⚠️ **401 on Refresh Locally**: Ensure `CLIENT_URL` in `server/.env` matches the browser origin (`http://localhost:5173`) and `withCredentials: true` is enabled.
- ⚠️ **503 on `/api/v1/health`**: Verify MongoDB is running and `MONGODB_URI` is reachable.
- 🤝 **Contributing**: Fork, create a feature branch, keep `npm --prefix server test`, `npm run lint`, and `npm run build:client` passing, and open a pull request.
- 📄 **License**: Undocumented (no `LICENSE` file in repository; `package.json` is marked `"private": true`).
