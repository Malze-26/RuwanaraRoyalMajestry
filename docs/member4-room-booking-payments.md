# Member 04 — Room Booking & Payment Management Documentation

**Course:** IS 3200 Digital Business Management  
**Business:** Ruwanara Royal Majestry Hotel  
**Module Owner:** Member 04  
**Primary Database Tables:** `RoomBookings`, `RoomAssignments`, `Payments`

---

## 1. Business Problem & Value

### Problem Addressed
Manual room reservations via phone calls, messages, or paper registers cause slow responses, double-booking errors, inconsistent deposit tracking, and poor visibility for both international/local guests and front-desk staff.

### Business Value Delivered
- **Frictionless Online Discovery & Booking:** Guests search live room availability by check-in/check-out dates and guest count, preview exact nightly pricing (including seasonal promo codes), and submit structured booking requests with generated reference numbers (`RR-...`).
- **Zero Double-Booking Risk:** Every customer request starts in a `PENDING` state. Staff confirmation re-verifies availability inside a PostgreSQL row-locked transaction (`SELECT ... FOR UPDATE` on `Rooms`), automatically returning `409 Conflict` on overlapping confirmed stays.
- **End-to-End Front-Desk Control:** Staff verify & confirm/reject requests, assign or reassign available rooms, record guest check-in/check-out (automatically syncing `Room.status` and `RoomStatusAuditLogs`), and manage deposits, partial/full settlements, and refunds with exact `Decimal` precision.
- **Transparent Customer Portal:** Customers track booking status, modify pending requests, cancel eligible bookings, and view real-time payment progress and remaining balances without calling reception.

---

## 2. Core Business Rules Implemented

1. **Pending Until Confirmed:** New bookings created via `POST /api/v1/room-bookings` always start as `PENDING`.
2. **Transactional Double-Booking Prevention:** `confirmRoomBooking` locks the target room row inside `prisma.$transaction`, re-checks overlapping `CONFIRMED` / `CHECKED_IN` bookings (`checkInDate < existing.checkOutDate AND checkOutDate > existing.checkInDate`), and rejects overlaps with HTTP `409`.
3. **Financial Precision & Overpayment Protection:** All amounts use `Prisma.Decimal`. Payment recording locks the target reservation row (`FOR UPDATE`), blocks amounts exceeding the remaining balance (`400`), enforces `FULL` payment equals remaining balance, and accurately subtracts `REFUND` transactions.
4. **Customer Isolation & RBAC:** Customers only access their own bookings (`/room-bookings/my`) and payments (`/payments/my`). Staff endpoints enforce role + granular permissions (`manageBookings`, `recordPayments`).
5. **Cross-Module Integration:**
   - **Member 3 (Rooms):** Reads active room catalog & updates room occupancy status (`OCCUPIED` / `AVAILABLE`) with audit logs on check-in/check-out.
   - **Member 7 (Dashboard & Reports):** Feeds real booking statuses, check-in/out records, and payment totals into management KPIs and reports.
   - **Member 8 (Offers & Notifications):** Re-validates promo codes server-side (`validatePromoCode`) and triggers in-app + email notifications (`notifyUser`) on booking request, update, confirmation, rejection, cancellation, and payment.

---

## 3. REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/room-bookings/available-rooms` | Public | Search available rooms by `checkInDate`, `checkOutDate`, `guestCount`, `category` |
| `GET` | `/room-bookings/availability` | Public | Check single room availability, conflicting dates, and total estimate |
| `POST` | `/room-bookings` | Customer | Submit new room booking request (`PENDING`) with optional `promoCode` |
| `GET` | `/room-bookings/my` | Customer | List own bookings with paid/remaining balances & assignment timeline |
| `PATCH` | `/room-bookings/:id/change-request` | Customer | Modify own `PENDING` booking dates, guests, or special requests |
| `PATCH` | `/room-bookings/:id/cancel` | Customer | Cancel own `PENDING` or `CONFIRMED` booking |
| `GET` | `/room-bookings` | Staff (`manageBookings`) | List & filter all bookings by `status`, `from`, `to`, `search` |
| `PATCH` | `/room-bookings/:id/confirm` | Staff (`manageBookings`) | Transactionally verify availability and confirm booking |
| `PATCH` | `/room-bookings/:id/reject` | Staff (`manageBookings`) | Reject `PENDING` booking with required reason |
| `GET` | `/room-assignments/available-rooms/:bookingId` | Staff (`manageBookings`) | List available rooms eligible for assignment |
| `POST` | `/room-assignments` | Staff (`manageBookings`) | Assign (or safely reassign) an available room to a confirmed booking |
| `PATCH` | `/room-assignments/:id/check-in` | Staff (`manageBookings`) | Record check-in timestamp, set booking `CHECKED_IN`, room `OCCUPIED` |
| `PATCH` | `/room-assignments/:id/check-out` | Staff (`manageBookings`) | Record check-out timestamp, set booking `CHECKED_OUT`, room `AVAILABLE` |
| `GET` | `/payments/gateway-config` | Authenticated | Get active online payment gateway mode (`PAYHERE_SANDBOX` or `SANDBOX_DEMO`) |
| `POST` | `/payments/online/initiate` | Customer | Create `PENDING` online payment & signed PayHere hash for own confirmed reservation |
| `POST` | `/payments/online/:id/complete` | Customer | Complete or decline sandbox 3D-Secure checkout (`PENDING` → `COMPLETED` / `FAILED`) |
| `POST` | `/payments/payhere/notify` | Public Webhook | Official PayHere server-to-server webhook verified via `md5sig` |
| `GET` | `/payments/my` | Customer | View own payment history and active reservation balances |
| `GET` | `/payments/payable-reservations` | Staff (`recordPayments`) | List confirmed room bookings & hall reservations with live balances |
| `GET` | `/payments` | Staff (`recordPayments`) | List & filter payment ledger (`paymentType`, `paymentMethod`, `search`) |
| `POST` | `/payments` | Staff (`recordPayments`) | Record `DEPOSIT`, `PARTIAL`, `FULL`, or `REFUND` payment |

---

## 4. Frontend Screens Implemented

- **Public Room Search & Booking (`frontend/src/pages/public/RoomBookingPage.jsx`)**: Luxury hero banner, date & guest availability search bar, selectable available room cards, live availability indicator, promo code input, sticky reservation quotation card, and booking reference confirmation screen.
- **Customer Portal — My Room Bookings (`frontend/src/pages/customer/MyRoomBookings.jsx`)**: KPI overview, status filter tabs, search, paid/balance summary, room assignment & check-in timeline, Modify Pending Request modal, and Cancel Booking confirmation modal.
- **Customer Portal — My Payments (`frontend/src/pages/customer/MyPayments.jsx`)**: Total billed/paid/due KPI cards, Room/Hall filter tabs, progress-bar balance table, and itemized payment transaction history.
- **Staff Dashboard — Manage Room Bookings (`frontend/src/pages/staff/ManageRoomBookings.jsx`)**: Operational KPIs, status/date/search filters, transactional Verify & Confirm, Reject modal with preset reasons, Assign Room modal, Check-In / Check-Out actions, and Quick Record Payment modal.
- **Staff Dashboard — Payments & Deposits (`frontend/src/pages/staff/ManagePayments.jsx`)**: Revenue KPIs, unified Room & Hall payment/refund recording form with auto-fill full balance, filterable transactions ledger, and printable Official Payment Receipt modal.

---

## 5. Verification & Testing

- **Automated Unit & API Integration Tests:**
  - `backend/tests/roomBooking.validator.test.js` (input, date, payment, and assignment validation)
  - `backend/tests/m4.api.test.js` (public search, 401/403 RBAC, customer isolation, double-booking `409 Conflict` lock, room assignment, check-in/check-out, deposit/overpayment/full payment lifecycle)
  - Run with: `cd backend && node --test tests/*.test.js`
- **Postman Collection:** `postman/Member4-Room-Booking-Payments.postman_collection.json`
- **Evaluation Scenarios Demonstrated:**
  - **Scenario 1 (International Customer Room Booking):** Date search → room selection → booking request (`RR-...`) → customer status tracking.
  - **Scenario 3 (Hotel Staff Management):** Review pending request → verify & confirm → assign room → check-in → record deposit & full settlement → print receipt.
  - **Scenario 5 (Management Decision-Making):** Recorded booking statuses, occupancy sync, and payments automatically power Member 7's management reports.
