# SpendWise — Offline-First PWA & Synchronization Architecture

## 1. PWA Stack & Caching Boundaries

- **Vite PWA Plugin (`vite-plugin-pwa`) + Workbox**:
  - **Precache**: App shell (`index.html`, JS/CSS bundles, fonts, manifest icons, offline fallback).
  - **Runtime Cache**: `CacheFirst` for immutable static assets; `NetworkFirst` (3s timeout) ONLY for non-sensitive reference reads (`GET /categories`, `GET /trips`).
  - **Strict No-Cache Rules**: Never cache `/api/v1/auth/*`, `/api/v1/users/*`, or mutating `POST`/`PATCH`/`DELETE` responses in the Service Worker HTTP cache.

---

## 2. IndexedDB Schema (`spendwise-offline-db`)

| Object Store | Key Path | Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `PendingExpenses` | `idempotencyKey` (UUID) | `userId`, `syncStatus`, `createdAt` | Locally saved personal/trip expense drafts (`PENDING_SYNC`, `SYNCING`, `SYNCED`, `FAILED`). |
| `PendingActivities` | `idempotencyKey` (UUID) | `userId`, `tripId`, `syncStatus` | Offline trip activities queued for sync. |
| `SyncQueue` | `queueId` (auto) | `syncStatus`, `nextRetryAt`, `entityType` | Ordered FIFO mutation queue with retry count & last error. |
| `SyncMetadata` | `key` | — | Stores `lastSyncedAt`, `pendingCount`, and non-sensitive sync state. |

> **Security Rule**: **Never** store passwords, JWT access tokens, or refresh tokens in IndexedDB. Each record stores `userId` so queued items are isolated per account.

---

## 3. Synchronization Workflow & Idempotency

```mermaid
sequenceDiagram
    participant U as User (Offline)
    participant IDB as IndexedDB
    participant Sync as SyncManager (Foreground / SW)
    participant API as Express API (/api/v1)
    participant DB as MongoDB

    U->>IDB: Create expense offline (idempotencyKey = UUID)
    IDB-->>U: Saved locally (status = PENDING_SYNC)
    Note over Sync: Connectivity restored (online event / Background Sync)
    Sync->>IDB: Read PENDING_SYNC items (FIFO)
    Sync->>API: POST /expenses + Header X-Idempotency-Key: UUID
    API->>DB: Lookup (userId, idempotencyKey)
    alt New key
        DB-->>API: Insert once & return 201 + serverId
    else Duplicate retry
        DB-->>API: Return existing doc (200 OK, no duplicate)
    end
    API-->>Sync: Server transaction ID
    Sync->>IDB: Mark SYNCED (or remove from SyncQueue)
```

---

## 4. Conflict Resolution & Browser Limitations

| Scenario | Resolution Strategy |
| :--- | :--- |
| **Duplicate Submission / Retry** | Backend enforces unique sparse `(userId, idempotencyKey)` index and returns the existing document instead of creating a duplicate. |
| **Network Drop Mid-Request** | Item stays `PENDING_SYNC` with exponential backoff retry; idempotency key guarantees safe replay. |
| **Expired Authentication (`401`)** | Axios triggers `/auth/refresh`; if refresh also expired, sync pauses and prompts user to re-login without losing IndexedDB drafts. |
| **Concurrent Edit / Deleted Record (`409` / `404`)** | Item moves to `FAILED` with conflict details surfaced in a **Sync Conflict Drawer** (user chooses Keep Local / Discard)—never silently overwritten. |
| **Background Sync Browser Limits** | Safari/iOS and Firefox do not reliably support the Background Sync API (`SyncManager`). SpendWise implements a **foreground retry fallback** triggered on `window.addEventListener('online')`, `visibilitychange`, app mount, and a manual **Sync Now** button. |
