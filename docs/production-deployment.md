# SpendWise — Production Deployment, Backup & Monitoring Guide

## 1. Production Environment Variables

### Backend (`server/.env`)
- `NODE_ENV=production`
- `PORT=5000`
- `API_PREFIX=/api/v1`
- `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/spendwise?retryWrites=true&w=majority`
- `CLIENT_URL=https://app.spendwise.example.com` (comma-separated if multiple origins)
- `JWT_ACCESS_SECRET=<64-char cryptographically random hex>`
- `JWT_REFRESH_SECRET=<64-char cryptographically random hex>`
- `JWT_ACCESS_EXPIRES_IN=15m`
- `JWT_REFRESH_EXPIRES_IN=30d`
- `BCRYPT_SALT_ROUNDS=12`
- `DEFAULT_TIMEZONE=Asia/Kolkata`
- `DEFAULT_CURRENCY=INR`

### Frontend (`client/.env.production`)
- `VITE_API_BASE_URL=https://api.spendwise.example.com/api/v1`
- `VITE_APP_NAME=SpendWise`
- `VITE_DEFAULT_TIMEZONE=Asia/Kolkata`
- `VITE_DEFAULT_CURRENCY=INR`

> **Cookie Note**: If frontend and backend are hosted on different domains (e.g., `app.example.com` and `api.otherdomain.com`), deploy behind a shared root domain (`app.spendwise.in` + `api.spendwise.in` or `/api` reverse proxy) so `HttpOnly` refresh cookies work reliably under `SameSite=Strict`/`Lax` and `Secure=true`.

---

## 2. MongoDB Atlas Configuration

1. Provision an **M10+ Replica Set** (required for ACID multi-document transactions in `runInTransaction` and automated continuous backups).
2. Enable **TLS 1.2+** in transit and Encryption at Rest.
3. Restrict Network Access to backend egress IPs (or VPC Peering / PrivateLink).
4. Create a dedicated least-privilege database user (`readWrite` on `spendwise` only).
5. Ensure Mongoose indexes are synced on release (`User`, `RefreshToken` TTL, `Category`, `Expense` sparse unique `occurrenceKey`, `Budget`, `Trip`, `TripActivity`, `SharedTrip`, `TripMember`, `SharedExpense`, `Settlement`, `AuditLog`).

---

## 3. Backend & Frontend Deployment

- **Backend**: Build with `server/Dockerfile` (Node 20 Alpine, `npm ci --omit=dev`, built-in `HEALTHCHECK` against `/api/v1/health`, graceful `SIGINT`/`SIGTERM` shutdown). Run behind an HTTPS reverse proxy (Nginx / Caddy / Render / Railway / AWS ALB) with `trust proxy` enabled.
- **Frontend**: Build with `npm --prefix client run build` (output in `client/dist/`) or `client/Dockerfile` (Nginx with `try_files $uri $uri/ /index.html` SPA fallback and immutable asset caching).

---

## 4. Backup Strategy

1. **Automated Cloud Snapshots**: Enable MongoDB Atlas Continuous Backup with Point-in-Time Recovery (PITR) and 7-day daily + 4-week weekly retention.
2. **Off-Site Encrypted Dumps**: Run nightly `mongodump --uri="$MONGODB_URI" --archive --gzip` encrypted via KMS/GPG to object storage (S3/GCS) in a secondary region.
3. **Restore Drills**: Verify restore into a staging cluster quarterly and validate `Expense`, `SharedExpense`, `Settlement`, and `AuditLog` integrity.

---

## 5. Logging & Monitoring

- **Request Correlation**: Every request receives `X-Request-Id` (`requestId.js`), propagated into error logs and error responses.
- **HTTP Access Logs**: `morgan('combined')` in production; ship stdout/stderr to centralized log aggregation (Datadog / CloudWatch / Grafana Loki).
- **Uptime & Health Alerts**: Poll `GET /api/v1/health` every 60s; alert on non-200 (`503` indicates MongoDB disconnection).
- **Security Alerts**: Monitor spikes in `401`, `403`, `429` (`RATE_LIMIT_EXCEEDED`), and `500` responses.
