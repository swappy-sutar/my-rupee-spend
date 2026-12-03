# SpendWise — Financial Analytics Architecture

## 1. Unified Aggregation Principles

All dashboard metrics and charts are computed via **MongoDB Aggregation Pipelines** on the unified `expenses` collection (`isDeleted: false`), using integer paise and `Asia/Kolkata` calendar boundaries.

### Critical Accounting Rules (Zero Double-Counting)
1. **Single-Count Guarantee**: Each `Expense` document is counted at most once.
2. **Personal Spending vs. Shared Obligations**:
   - **Personal Spending** = `Expense` documents with `transactionType: 'EXPENSE'`, `sharedTripId: null`, `userId: req.user.id` (includes solo `tripId` expenses).
   - **Shared Trip Total Spending** = Sum of `amountPaise` (`* -1` if `isRefund`) across `sharedTripId` expenses where user is an active `TripMember`.
   - **User's Individual Shared Obligation** = Sum of `splits[userId].amountPaise` (`* -1` if `isRefund`)—**never** raw upfront `paidBy` total—so paying ₹6,000 on a 50/50 trip reflects ₹3,000 of actual consumption rather than ₹6,000.
3. **Refunds (`isRefund: true`)**: Treated as `-amountPaise` in net spending and individual share aggregations.

---

## 2. Dashboard Metrics Definitions

| Metric | Definition (Integer Paise) |
| :--- | :--- |
| **Total Income** | Sum of `amountPaise` where `transactionType = 'INCOME'`, `userId = req.user.id` in period. |
| **Personal Expenses** | Sum of `amountPaise` (`-` if refund) where `transactionType = 'EXPENSE'`, `sharedTripId = null` in period. |
| **Shared Expense Share** | Sum of user's `splits[].amountPaise` (`-` if refund) in `sharedTripId` expenses in period. |
| **Total Outflow** | `Personal Expenses + Shared Expense Share`. |
| **Net Savings** | `Total Income - Total Outflow`. |
| **Travel Spending** | Sum of `Personal Travel Expenses (tripId != null)` + `Shared Trip Share`. |
| **Remaining Monthly Budget** | `Monthly Overall Budget limitPaise - Current Month Personal/Outflow Expense`. |
| **Average Daily Spending** | `Math.round(Total Outflow / range.dayCount)`. |

---

## 3. Aggregation Pipeline Pattern (Timezone-Safe)

```javascript
Expense.aggregate([
  {
    $match: {
      userId: userObjectId,
      isDeleted: false,
      transactionType: 'EXPENSE',
      sharedTripId: null,
      transactionDate: { $gte: range.startUtc, $lte: range.endUtc },
    },
  },
  {
    $group: {
      _id: {
        $dateToString: { format: '%Y-%m-%d', date: '$transactionDate', timezone: 'Asia/Kolkata' },
      },
      totalPaise: {
        $sum: { $cond: ['$isRefund', { $multiply: ['$amountPaise', -1] }, '$amountPaise'] },
      },
      count: { $sum: 1 },
    },
  },
  { $sort: { _id: 1 } },
]);
```
