# REST API Endpoints Contract (`/api/v1`)

Shared endpoint blueprint for **Frontend** and **Backend** alignment. All protected routes require `Authorization: Bearer <token>`.

---

## Standard Response Envelope

```json
{
  "success": true,
  "message": "Optional human-readable summary",
  "data": {}
}
```

Errors should return consistent HTTP status codes (`400`, `401`, `403`, `404`, `409` for booking conflicts, `500`) with `{ "success": false, "message": "...", "errors": [] }`.

---

## 1. Auth & Customer Account (`/api/v1/auth`, `/api/v1/customers`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register new customer account |
| `POST` | `/auth/login` | Public | Login (customer or staff) and return JWT |
| `POST` | `/auth/logout` | Public | Logout confirmation |
| `POST` | `/auth/forgot-password` | Public | Request password reset email |
| `POST` | `/auth/reset-password` | Public | Reset password with token |
| `POST` | `/auth/change-password` | Authenticated | Change password with current password |
| `GET` | `/auth/me` | Authenticated | Get current authenticated user profile |
| `GET` | `/customers/profile` | Customer | Get own customer profile |
| `PATCH` | `/customers/profile` | Customer | Update own profile & email opt-in |
| `GET` | `/customers/dashboard` | Customer | Get unified bookings, reservations, payments & counts |
| `GET` | `/customers` | Staff (`manageEnquiries`) | Search & list registered customers (CRM) |
| `GET` | `/customers/:id` | Staff (`manageEnquiries`) | View customer CRM profile & history |

## 2. Public Hotel Content (`/api/v1/public` or domain routes)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/rooms` | Public | List/search rooms by check-in, check-out, guest count |
| `GET` | `/rooms/:id` | Public | Room details & images |
| `GET` | `/rooms/:id/availability` | Public | Check room availability & calculate price |
| `GET` | `/halls` | Public | List halls with packages & services |
| `GET` | `/halls/:id/availability` | Public | Check hall date/time availability (busy times only, no other customer's details) |
| `GET` | `/hall-visits/slots?hallId=&date=` | Public | Free one-hour slots (09:00-17:00) to visit and see a hall |
| `GET` | `/restaurants` | Public | List restaurants/bars with menu categories & items |
| `GET` | `/facilities` | Public | List pool and hotel facilities |
| `GET` | `/offers` | Public | List active promotional offers |
| `POST` | `/enquiries` | Public | Submit contact/service enquiry |

## 3. Customer Bookings, Reservations & Feedback

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/room-bookings` | Customer | Submit new room booking request (`PENDING`) |
| `GET` | `/room-bookings/my` | Customer | View own room bookings |
| `PATCH` | `/room-bookings/:id/change-request` | Customer | Update own pending booking dates/guest details; confirmed changes require staff review |
| `PATCH` | `/room-bookings/:id/cancel` | Customer | Cancel own booking (if allowed) |
| `GET` | `/room-bookings` | Staff | List/filter all room bookings |
| `PATCH` | `/room-bookings/:id/confirm` | Staff | Re-check availability in a transaction and confirm |
| `PATCH` | `/room-bookings/:id/reject` | Staff | Reject a pending booking with a reason |
| `POST` | `/room-assignments` | Staff | Assign the confirmed booking's room |
| `PATCH` | `/room-assignments/:id/check-in` | Staff | Record guest check-in and update booking status |
| `PATCH` | `/room-assignments/:id/check-out` | Staff | Record guest check-out and update booking status |
| `POST` | `/hall-reservations` | Customer | Submit new hall reservation request (`PENDING`) |
| `GET` | `/hall-reservations/my` | Customer | View own hall reservations |
| `PATCH` | `/hall-reservations/:id/change-request` | Customer | Request change for own hall reservation |
| `PATCH` | `/hall-reservations/:id/cancel` | Customer | Cancel own hall reservation |
| `POST` | `/hall-visits` | Customer | Book a time to visit and see a hall before reserving (`REQUESTED`) |
| `GET` | `/hall-visits/my` | Customer | View own hall visits |
| `PATCH` | `/hall-visits/:id/cancel` | Customer | Cancel own upcoming hall visit |
| `GET` | `/payments/my` | Customer | View own payment records & balances |
| `GET` | `/payments` | Staff | View recorded payments (optionally filter by booking/reservation) |
| `POST` | `/payments` | Staff | Record a deposit/partial/full payment against one reservation |
| `GET` | `/notifications` | Authenticated | List own notifications & mark as read |
| `GET` | `/enquiries/my` | Customer | List own submitted enquiries and staff replies |
| `POST` | `/feedback` | Customer | Submit feedback/review |
| `GET` | `/feedback/my` | Customer | List own submitted feedback |
| `GET` | `/feedback/public` | Public | List published guest feedback |
| `POST` | `/complaints` | Customer | Submit complaint |
| `GET` | `/complaints/my` | Customer | List own complaints and resolution notes |

## 4. Staff & Admin Dashboard (`/api/v1/staff/...` or role-guarded routes)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/room-bookings` | Staff | List/filter all room bookings |
| `PATCH` | `/room-bookings/:id/confirm` | Staff | Re-check availability in transaction & confirm |
| `PATCH` | `/room-bookings/:id/reject` | Staff | Reject booking with reason & notify customer |
| `POST` | `/room-assignments` | Staff | Assign room & manage check-in / check-out |
| `GET` | `/hall-reservations` | Staff | List/filter all hall reservations |
| `PATCH` | `/hall-reservations/:id/quotation` | Staff | Prepare/update hall reservation quotation & details |
| `PATCH` | `/hall-reservations/:id/confirm` | Staff | Re-check hall availability in transaction & confirm |
| `PATCH` | `/hall-reservations/:id/reject` | Staff | Reject reservation with reason & notify customer |
| `PATCH` | `/hall-reservations/:id/complete` | Staff | Mark a confirmed event as completed after the event date |
| `POST` | `/hall-reservations/:id/deposits` | Staff | Record hall advance/payment; a PENDING request with no clash is auto-confirmed |
| `GET` | `/hall-visits` | Staff | List/filter hall visits (status, hall, upcoming) |
| `PATCH` | `/hall-visits/:id/confirm` | Staff | Confirm a requested visit |
| `PATCH` | `/hall-visits/:id/reschedule` | Staff | Move a visit to another free slot (stays confirmed) |
| `PATCH` | `/hall-visits/:id/staff-cancel` | Staff | Cancel a visit with a reason for the customer |
| `PATCH` | `/hall-visits/:id/outcome` | Staff | Mark a past confirmed visit `VISITED` or `NO_SHOW` |
| `POST/PATCH/DELETE` | `/rooms`, `/halls`, `/menus`, `/facilities`, `/offers` | Staff / Admin | Manage hotel catalog and content |
| `POST` | `/payments` | Staff | Record deposit/payment & update balance |
| `GET` | `/enquiries`, `/complaints`, `/feedback` | Staff | Review and filter customer communications |
| `PATCH` | `/enquiries/:id/respond`, `/feedback/:id/moderation`, `/complaints/:id` | Staff | Reply to enquiries, publish/feature feedback, and resolve complaints |
| `GET` | `/reports/summary` | Staff / Admin | Generate basic occupancy, booking, and revenue reports |
| `GET/POST/PATCH` | `/staff`, `/roles` | Admin | Manage staff users, roles, and permissions |

---

## 5. Notifications & Marketing (Member 8)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/notifications?page=1&limit=20&unread=true` | Authenticated | List **own** notifications (`{ items, total, unread, page, pages }`) |
| `GET` | `/notifications/unread-count` | Authenticated | Unread badge counter (`{ count }`) |
| `PATCH` | `/notifications/read-all` | Authenticated | Mark all own notifications as read |
| `PATCH` | `/notifications/:id/read` | Authenticated | Mark one own notification as read (404 if not yours) |
| `DELETE` | `/notifications/:id` | Authenticated | Delete one own notification |
| `GET` | `/offers?applicableTo=ROOMS` | Public | **Live** offers only (`isActive` and inside `validFrom`–`validTo`) |
| `GET` | `/offers/:id` | Public | One live offer |
| `GET` | `/offers/manage` | Staff / Admin | All offers with computed `status` (`LIVE`, `SCHEDULED`, `INACTIVE`, `EXPIRED`) |
| `POST` | `/offers` | Staff / Admin | Create offer |
| `PATCH` | `/offers/:id` | Staff / Admin | Update offer (partial) |
| `PATCH` | `/offers/:id/status` | Staff / Admin | Activate / deactivate `{ isActive }` |
| `DELETE` | `/offers/:id` | Staff / Admin | Delete offer |
| `GET` | `/marketing/audience` | Staff / Admin | Number of customers with `marketingOptIn = true` |
| `POST` | `/marketing/offers/:id/send-email` | Staff / Admin | Email + in-app `PROMOTION` notification for a **live** offer, opted-in customers only |
| `GET` | `/offers/validate-code?code=XMAS25&service=ROOMS&amount=40000` | Customer (login) | Validate a promo code for `ROOMS` / `HALLS` / `DINING` and price it: `{ valid, offer, originalAmount, discountAmount, finalAmount }` (404 if invalid, expired or wrong service) |

**Trigger contract for Members 2, 4, 5:** `notifyUser({ userId, title, message, type, referenceId, referenceType, sendEmailNotification })` from `services/notification.service.js` (unchanged signature). It never throws on email failure.

**Promo codes in bookings (Members 4 & 5):** call `validatePromoCode({ code, service, amount })` from `services/offer.service.js` on the backend when computing the final price (never trust a client-side total). In the UI, drop in `<PromoCodeInput service="ROOMS" amount={total} onChange={...} />`.
