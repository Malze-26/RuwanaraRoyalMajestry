# System Architecture & Operational Rules

## 1. Architectural Pattern

The system follows a **decoupled client-server architecture** backed by a single shared **PostgreSQL** database:

```text
[ React.js + Tailwind CSS Frontend ]
   ├── Public Website (Visitors)
   ├── Customer Portal (Registered Customers)
   └── Staff & Admin Dashboard (Staff / Admin)
                 │
                 │  HTTPS / REST JSON + JWT Auth
                 ▼
[ Node.js + Express.js REST API (/api/v1) ]
   ├── Routes & Validators
   ├── Auth & RBAC Middlewares
   ├── Controllers & Services (Transactions + Conflict Checks)
   ├── Nodemailer (Email Notifications)
   └── Prisma ORM
                 │
                 ▼
[ PostgreSQL Shared Database (22 Tables) ]
```

---

## 2. Main Users & Access Boundaries

| User Type | Access Scope |
| :--- | :--- |
| **Website Visitor** | Public GET endpoints only (hotel info, rooms, halls, packages, restaurants/menus, facilities, offers) and submitting public enquiries. |
| **Registered Customer** | Own profile, password reset, own room bookings, own hall reservations, own payment history, own notifications, and submitting feedback/complaints. Cannot view other customers' private records. |
| **Hotel Staff** | Staff dashboard modules permitted by their assigned `Role` and permissions: reviewing bookings/reservations, confirming/rejecting requests, assigning rooms, managing check-in/check-out, recording payments, answering enquiries, managing content. |
| **Administrator** | Full staff capabilities plus managing staff accounts, roles/permissions, website content, hotel services, and system settings. |

---

## 3. Critical Booking & Reservation Rules

1. **Initial Pending State**
   - Every room booking request and hall reservation request submitted by a customer is created with status `PENDING`.
   - A request does not lock inventory permanently until authorized hotel staff confirm it.
2. **Pre-Confirmation Availability Re-Check**
   - Before changing a booking or reservation to `CONFIRMED`, the backend **must** re-check availability inside a database transaction (`prisma.$transaction`).
3. **No Overlapping Confirmed Room Bookings**
   - Two `CONFIRMED` (or active `CHECKED_IN`) bookings for the same room must never overlap in dates.
   - Standard date-range overlap condition:
     `existingCheckIn < requestedCheckOut AND existingCheckOut > requestedCheckIn`
4. **No Overlapping Confirmed Hall Reservations**
   - Two `CONFIRMED` reservations for the same hall must never overlap on the same event date and time window (`existingStart < requestedEnd AND existingEnd > requestedStart`).
5. **Status Change Audit Trail**
   - Every status transition (confirm, reject, cancel, modify, check-in, check-out) must record the timestamp and the responsible user ID (`updatedBy` / `decidedBy` / audit log fields).

---

## 4. Security & Data Integrity Requirements

- **Password Hashing**: Hash all passwords with `bcrypt` using an appropriate salt round cost (e.g., 10–12). Never store or return plain-text passwords.
- **JWT Authentication**: Protect all customer, staff, and admin routes with JWT verification middleware.
- **Role & Permission Enforcement**: Verify both user role and granular staff permissions on every protected endpoint.
- **Backend Validation**: Never trust client-calculated totals alone—recalculate booking prices, hall package totals, and balances on the backend, and validate all request payloads.
- **Decimal Monetary Values**: Store all prices, fees, deposits, and payment amounts as PostgreSQL `DECIMAL` / Prisma `Decimal` types.
- **Notifications**: Trigger both in-app (`Notifications` table) and email (`Nodemailer`) updates for booking requests, confirmations, rejections, changes, cancellations, and payments.
