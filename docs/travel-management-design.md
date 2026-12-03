# SpendWise — Travel & Activity Tracking Design

## 1. Scope & Design Principles

- **Manual Tracking Only (v1)**: No continuous background GPS tracking; users record trips, optional odometer readings, and milestone activities manually.
- **Financial Separation**: `TripActivity` records are itinerary/history events and **do not** store standalone monetary balances; instead, an activity may optionally reference an `Expense` (`expenseId`).
- **Safe Trip Deletion**: Deleting a `Trip` soft-deletes the trip and its `TripActivity` records, unlinks `Expense.tripId = null`, and **never** deletes original financial `Expense` transactions.

---

## 2. `Trip` & `TripActivity` Models

### `Trip` (`trips`)
- `ownerId` (`ObjectId`, ref `User`, required)
- `title`, `startLocation`, `destination`
- `startDate`, `endDate` (UTC `Date`, `endDate >= startDate`)
- `purpose` (`leisure | work | family | pilgrimage | adventure | other`)
- `transportType` (`car | bike | train | flight | bus | cab | other`)
- `startOdometer`, `endOdometer` (optional `Number >= 0`, `endOdometer >= startOdometer`)
- `totalDistanceKm` (auto-calculated from `endOdometer - startOdometer` if omitted)
- `description`, `photos` (safe `http/https` URLs), `status` (`planned | ongoing | completed | cancelled`), `isDeleted`

### `TripActivity` (`trip_activities`)
- `tripId` (`ObjectId`, ref `Trip`, required, indexed)
- `userId` (`ObjectId`, ref `User`, required)
- `activityType`: `VISITED_PLACE | FOOD_STOP | PETROL_STOP | HOTEL_STAY | SHOPPING | TRANSPORT | OTHER`
- `name`, `location`, `activityAt` (UTC `Date`), `description`, `expenseId` (optional ref `Expense`), `imageUrl` (optional safe URL), `isDeleted`

---

## 3. Travel Analytics (`GET /api/v1/trips/history`)

Computed via `tripService.getTravelHistoryStats(userId, timeZone)` using `Asia/Kolkata` boundaries:
- **Last Trip Date**: Latest `endDate` across non-deleted user trips.
- **Total Trips**: Count of non-deleted trips.
- **Total Distance (km)**: Sum of `totalDistanceKm`.
- **Total Travel Expenses (paise)**: Sum of unified `Expense` records linked via `tripId` or authorized `sharedTripId`.
- **Average Trip Spending (paise)**: `Math.round(totalTravelSpendingPaise / totalTrips)` when `totalTrips > 0`.
- **Most Visited Destinations**: Top destinations ranked by visit count.
- **Monthly Travel Statistics**: Trips count, distance km, and travel spending grouped by `YYYY-MM` in `Asia/Kolkata`.
