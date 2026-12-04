# my₹spend (`my-rupee-spend`)

> **Your Money. Your Journey.**

Production-ready personal & couple expense management application with Indian Rupee (`INR` / integer paise) precision, `Asia/Kolkata` calendar reporting, travel history & activity tracking, shared trip splitting/settlements, budgets, and scheduled recurring expenses.

## Project Structure

```text
my-rupee-spend/
├── client/                 # React + Vite + Tailwind CSS + Recharts frontend
├── server/                 # Node.js + Express + Mongoose REST API (/api/v1)
├── docs/                   # Architecture, schema, API, audit, and deployment docs
└── package.json            # Monorepo root scripts
```

## Implemented Modules

- **Authentication & Profile**: Dual-token JWT (in-memory access token + rotating `HttpOnly` refresh cookie with reuse detection), `bcrypt` hashing, `logout-all`, profile & password management.
- **Expenses & Categories**: Full expense CRUD, 13 expense + 5 income default categories, custom categories with Lucide icons & colors, safe category deletion with reassignment, IST date-boundary filtering, search, sort, and pagination.
- **Financial Dashboard**: MongoDB aggregation analytics across 6 reporting periods (`today`, `this_week`, `this_month`, `last_month`, `this_year`, `custom`) with 5 interactive Recharts visualizations.
- **Travel History & Activities**: Trip creation (odometer auto-distance, photos), chronological activity timeline, expense linking/breakdown, and safe trip deletion preserving original `Expense` transactions.
- **Shared Trips & Couple Expenses**: Email & secure token invitations, equal/percentage/fixed splits, unequal participant contributions, refunds, greedy balance calculation, idempotent settlements, and `AuditLog`.
- **Budgets & Recurring Expenses**: Overall & category budgets with spending alerts, plus daily/weekly/monthly/yearly recurring job with `occurrenceKey` duplicate prevention.

## Documentation

- [System Architecture](docs/architecture.md)
- [MongoDB Database Schema](docs/database-schema.md)
- [REST API Documentation](docs/api-documentation.md)
- [Development Roadmap](docs/development-roadmap.md)
- [Production Deployment Guide](docs/production-deployment.md)
- [Production Readiness Audit Report](docs/security-audit-report.md)

## Setup & Commands

```bash
# Install all dependencies
npm run install:all

# Start backend (http://localhost:5000/api/v1) and frontend (http://localhost:5173)
npm run dev

# Run backend test suite (23 tests across 7 suites)
npm --prefix server test

# Lint client & syntax-check server
npm run lint

# Build production frontend bundle
npm run build:client
```
