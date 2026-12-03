# SpendWise — India-Specific Currency & Timezone Rules

## 1. Currency Architecture (`INR` / Integer Paise)

1. **Storage & Calculation**: Every monetary field is stored as a **safe integer in paise** (`1 INR = 100 paise`).
   - `₹100` -> `10000` paise
   - `₹250.50` -> `25050` paise
   - `₹1,000` -> `100000` paise
2. **Conversion Utilities (`client/src/utils/formatCurrency.js` & `server/src/utils/money.js`)**:
   - `rupeesToPaise(input)`: Parses `^(\d+)(?:\.(\d{1,2}))?$` using integer string arithmetic (`rupees * 100 + paise`)—never `parseFloat(val) * 100`.
   - `paiseToRupeesInput(paise)`: Converts `25050` -> `"250.50"`.
   - `formatPaiseToINR(paise)`: Uses `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` -> `"₹1,000.00"`.
   - `validatePaiseAmount(val)`: Asserts `Number.isInteger(val) && val >= 1 && val <= 100_000_000_00`.

---

## 2. Timezone Architecture (`Asia/Kolkata` + UTC)

1. **Database Storage**: All `Date` values in MongoDB are stored in **UTC**.
2. **Never Depend on Server Local Timezone**: All date-boundary math uses explicit IANA timezone offsets (`Asia/Kolkata`, UTC+05:30) or MongoDB `$dateToString` / `$dateTrunc` with `{ timezone: 'Asia/Kolkata' }`.
3. **Display**: Client formats UTC ISO strings using `Intl.DateTimeFormat('en-IN', { timeZone: user.timezone || 'Asia/Kolkata' })`.

### Reporting Periods (`getReportingPeriodRange` in `server/src/utils/dateTz.js`)
Weeks are defined as **Monday to Sunday**.

| Period Key | `Asia/Kolkata` Calendar Definition | Example UTC Interval (for `2026-12-03` IST) |
| :--- | :--- | :--- |
| `today` | `00:00:00.000` to `23:59:59.999` today IST | `2026-12-02T18:30:00.000Z` .. `2026-12-03T18:29:59.999Z` |
| `yesterday` | `00:00:00.000` to `23:59:59.999` yesterday IST | `2026-12-01T18:30:00.000Z` .. `2026-12-02T18:29:59.999Z` |
| `this_week` | Current Monday `00:00` to Sunday `23:59:59.999` IST | `2026-11-29T18:30:00.000Z` .. `2026-12-06T18:29:59.999Z` |
| `last_week` | Previous Monday `00:00` to Sunday `23:59:59.999` IST | `2026-11-22T18:30:00.000Z` .. `2026-11-29T18:29:59.999Z` |
| `this_month` | 1st `00:00` to last day `23:59:59.999` of month IST | `2026-11-30T18:30:00.000Z` .. `2026-12-31T18:29:59.999Z` |
| `last_month` | 1st to last day of previous month IST (handles 28/29/30/31) | `2026-10-31T18:30:00.000Z` .. `2026-11-30T18:29:59.999Z` |
| `this_year` | Jan 1 `00:00` to Dec 31 `23:59:59.999` IST | `2025-12-31T18:30:00.000Z` .. `2026-12-31T18:29:59.999Z` |
| `custom` | User `startDate` `00:00` to `endDate` `23:59:59.999` IST | Exact IST-to-UTC bounds |
