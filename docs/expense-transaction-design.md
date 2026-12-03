# SpendWise — Unified Expense & Transaction Design

## 1. Unified Transaction Philosophy

Instead of maintaining separate `Expense`, `Income`, and `SharedExpense` collections (which causes duplicated records and complex cross-collection analytics), SpendWise converges all monetary inflows and outflows into **one central `Expense` (Transaction) collection**.

### Key Benefits
- **Zero Duplication**: A shared trip expense is stored **once** in `expenses` with `sharedTripId` and `splits[]`—never duplicated into a second personal expense.
- **Single Source of Truth for Analytics**: Daily, weekly, monthly, yearly, travel, and shared analytics all query the same indexed `expenses` collection, guaranteeing each transaction is counted **at most once**.
- **Consistent Idempotency**: Both offline PWA sync (`idempotencyKey`) and recurring jobs (`occurrenceKey`) deduplicate against the same collection.

---

## 2. Unified `Expense` Mongoose Schema

```javascript
const contributionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amountPaise: { type: Number, required: true, min: 0 }, // integer
  },
  { _id: false }
);

const splitSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    shareBasisPoints: { type: Number, min: 0, max: 10000, default: null },
    amountPaise: { type: Number, required: true, min: 0 }, // integer
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // authenticated creator/owner
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amountPaise: { type: Number, required: true, min: 1 }, // strictly integer paise
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    transactionType: { type: String, enum: ['EXPENSE', 'INCOME'], required: true, default: 'EXPENSE' },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'debit_card', 'credit_card', 'bank_transfer', 'other'],
      default: 'upi',
    },
    transactionDate: { type: Date, required: true, default: Date.now }, // stored in UTC
    description: { type: String, trim: true, maxlength: 300, default: '' },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', default: null },
    sharedTripId: { type: mongoose.Schema.Types.ObjectId, ref: 'SharedTrip', default: null },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    contributions: { type: [contributionSchema], default: [] },
    splitType: { type: String, enum: ['none', 'equal', 'percentage', 'fixed'], default: 'none' },
    splits: { type: [splitSchema], default: [] },
    isRefund: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    idempotencyKey: { type: String, trim: true, default: undefined }, // offline PWA sync UUID
    recurringExpenseId: { type: mongoose.Schema.Types.ObjectId, ref: 'RecurringExpense', default: null },
    occurrenceKey: { type: String, default: undefined }, // recurring job deduplication
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);
```

### Required Indexes
- `{ userId: 1, isDeleted: 1, transactionDate: -1 }`
- `{ userId: 1, isDeleted: 1, transactionType: 1, transactionDate: -1 }`
- `{ userId: 1, isDeleted: 1, categoryId: 1, transactionDate: -1 }`
- `{ tripId: 1, isDeleted: 1, transactionDate: -1 }`
- `{ sharedTripId: 1, isDeleted: 1, transactionDate: -1 }`
- `{ paidBy: 1, isDeleted: 1, transactionDate: -1 }`
- `{ 'splits.userId': 1, isDeleted: 1, transactionDate: -1 }`
- `{ userId: 1, idempotencyKey: 1 }` (`unique: true, sparse: true`)
- `{ userId: 1, occurrenceKey: 1 }` (`unique: true, sparse: true`)

---

## 3. Ownership & Authorization Rules

1. **Authenticated Owner**: `userId` is always derived from `req.user.id`—never from `req.body`.
2. **Personal Expenses (`sharedTripId === null`)**:
   - Readable, editable, and deletable **only** by `expense.userId === req.user.id`. Any other user receives `403 Forbidden`.
3. **Personal Trip Expenses (`tripId !== null`, `sharedTripId === null`)**:
   - `expenseService` verifies `Trip.ownerId === req.user.id` before linking.
   - Deleting the `Trip` sets `tripId: null` on linked `Expense` documents and **never** deletes the financial records.
4. **Shared Trip Expenses (`sharedTripId !== null`)**:
   - `tripId` and `sharedTripId` are mutually exclusive (`422` if both provided).
   - Readable by any active `TripMember` of `sharedTripId`.
   - Editable/deletable only by `expense.userId` (creator) or `SharedTrip.createdBy` (trip owner); other members or outsiders receive `403 Forbidden`.
5. **Model Validation Invariants**:
   - `amountPaise` must be a positive integer (`Number.isInteger(amountPaise) && amountPaise >= 1`).
   - When `sharedTripId !== null`, `sum(contributions.amountPaise) === amountPaise` and `sum(splits.amountPaise) === amountPaise`.
