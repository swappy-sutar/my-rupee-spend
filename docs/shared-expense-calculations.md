# SpendWise — Shared Expense Splitting & Settlement Engine

## 1. Financial Precision & Invariants

1. **Integer Paise Only**: All monetary inputs, splits, contributions, and settlements are 100% integer paise (`₹100.00 = 10000`). Floating-point arithmetic is forbidden.
2. **Sum Invariants**:
   - `sum(contributions.amountPaise) === expense.amountPaise`
   - `sum(splits.amountPaise) === expense.amountPaise`
   - `sum(memberBalances.netBalancePaise) === 0` (closed zero-sum ledger)
3. **Deterministic Remainder Allocation**:
   - **Equal Split**: `base = Math.floor(totalPaise / n)`, `rem = totalPaise % n`. Participants are sorted deterministically by `userId` ascending; the first `rem` participants receive `base + 1` paise and the rest receive `base`.
   - **Percentage Split**: Percentages convert to integer basis points (`0..10000`, must sum to `10000`). Allocations use `Math.floor((totalPaise * bps) / 10000)` and distribute leftover paise via **Hamilton's largest-remainder method** (tie-broken by `userId` ascending).
   - **Fixed Amount Split**: Validated as non-negative integers summing strictly to `totalPaise`.

---

## 2. Net Balance & Settlement Formula

$$\text{Net Balance}_u = (\text{Paid}_u - \text{Share}_u) + (\text{SettlementsPaid}_u - \text{SettlementsReceived}_u)$$

- **Positive (`> 0`)**: Money to receive (Creditor).
- **Negative (`< 0`)**: Money to pay (Debtor).
- **Zero (`0`)**: Settled.

### Worked Example 1 — Unequal Contributions + Equal 50/50 Split
- **Total Trip Expense**: ₹10,000 (`1000000` paise)
- **Contributions**: Swapnil paid ₹6,000 (`600000` paise); Partner paid ₹4,000 (`400000` paise).
- **Equal Split**: ₹5,000 (`500000` paise) each.
- **Result**:
  - Swapnil: `600000 - 500000 = +100000` (+₹1,000 to receive)
  - Partner: `400000 - 500000 = -100000` (-₹1,000 to pay)
  - Suggested settlement: **Partner owes Swapnil ₹1,000**.

### Worked Example 2 — Odd Paise Remainder
- **Total Expense**: ₹1.01 (`101` paise), Equal 2-way split (`u1`, `u2` sorted).
- `base = 50`, `rem = 1` -> `u1 = 51` paise, `u2 = 50` paise (`51 + 50 = 101`).

### Worked Example 3 — Refunds & Cancellations (`isRefund: true`)
- Normal expense (`isRefund: false`) applies `+1` sign to `paidPaise` and `sharePaise`.
- Refund (`isRefund: true`) applies `-1` sign: e.g., Swapnil receives a ₹2,000 hotel deposit refund on a 50/50 split -> Swapnil's `paidPaise` decreases by `200000`, each member's `sharePaise` decreases by `100000`, and `totalTripExpensesPaise` decreases by `200000`.

---

## 3. Settlement Workflow & Safeguards

1. **Partial & Full Settlements**: A debtor can settle any positive integer `amountPaise` up to `min(|debtorNet|, creditorNet)`. Over-settlement returns `400 Bad Request`.
2. **Duplicate Prevention**: `POST /shared-trips/:tripId/settlements` requires/accepts `idempotencyKey` (`X-Idempotency-Key` header or body) backed by a sparse unique `(sharedTripId, idempotencyKey)` index, returning `409 Conflict` on replay.
3. **ACID Transactions & Audit Trail**: Multi-document writes (`SharedExpense` / `Settlement` + `AuditLog`) execute inside `runInTransaction()` (`mongoose.startSession()` + `withTransaction` on MongoDB replica sets, with safe fallback on standalone dev instances).
4. **Unit Test Coverage**: `server/tests/sharedTrip.test.js` validates odd-paise equal/percentage splits, unequal contributions, fixed splits, refunds, partial/full settlements, over-settlement blocking, duplicate idempotency rejection, and member-only authorization.
