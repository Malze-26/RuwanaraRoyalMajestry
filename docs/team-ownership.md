# Team Ownership & Integration Guide (9 Members)

This document maps each of the **9 team members** to their assigned module, database tables, backend/frontend file boundaries, API endpoints, and integration rules to prevent merge conflicts and duplicated effort.

---

## 1. Module Ownership Matrix

| Member | Assigned Module | Primary DB Tables | API Route Prefix(es) | Backend Files (`backend/src/...`) | Frontend Files (`frontend/src/...`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Member 1** | Public Website & Hotel Information | *(Consumes public endpoints from M3, M5, M6, M8)* | `GET /rooms`, `/halls`, `/facilities`, `/offers`, `POST /enquiries` | Uses shared public read endpoints (no exclusive tables) | `components/layout/Navbar*`, `Footer*`; `pages/public/{Home,About,Contact}*` (incl. Google Maps) |
| **Member 2** | Customer Accounts & CRM | `Users` (auth), `Customers`, `Enquiries`, `Feedback`, `Complaints` | `/auth/*`, `/customers/*`, `/enquiries/*`, `/feedback/*`, `/complaints/*` | `auth.*`, `customer.*`, `enquiry.*`, `feedback.*`, `complaint.*` | `context/AuthContext*`; `pages/auth/*`; `pages/customer/{Profile,BookingHistory,Feedback}*`; `api/authApi*`, `customerApi*` |
| **Member 3** | Room Information & Management | `Rooms`, `RoomImages` | `/rooms/*` | `room.*`, `roomImage.*` | `pages/public/Rooms*`, `RoomDetails*`; `components/public/RoomCard*`; `pages/staff/ManageRooms*`; `api/roomApi*` |
| **Member 4** | Room Booking & Payment Management | `RoomBookings`, `RoomAssignments`, `Payments` | `/room-bookings/*`, `/room-assignments/*`, `/payments/*` | `roomBooking.*`, `roomAssignment.*`, `payment.*` | `pages/public/RoomBooking*`; `pages/customer/MyRoomBookings*`, `MyPayments*`; `pages/staff/{ManageRoomBookings,RoomAssignments,Payments}*`; `api/bookingApi*`, `paymentApi*` |
| **Member 5** | Wedding & Conference Reservations | `Halls`, `HallPackages`, `HallServices`, `HallReservations` | `/halls/*`, `/hall-reservations/*` | `hall.*`, `hallReservation.*` | `pages/public/Halls*`, `HallDetails*`; `pages/customer/MyHallReservations*`; `pages/staff/{ManageHalls,ManageHallReservations}*`; `api/hallApi*` |
| **Member 6** | Restaurant, Bar & Facilities | `Restaurants`, `MenuCategories`, `MenuItems`, `Facilities` | `/restaurants/*`, `/menus/*`, `/facilities/*` | `restaurant.*`, `menu.*`, `facility.*` | `pages/public/{RestaurantBar,PoolFacilities}*`; `pages/staff/{ManageMenus,ManageFacilities}*`; `api/restaurantApi*`, `facilityApi*` |
| **Member 7** | Staff Dashboard & Reports | `Roles`, `Staff` *(aggregates `RoomBookings`, `HallReservations`, `Payments` for reports)* | `/staff/*`, `/roles/*`, `/reports/*` | `staff.*`, `role.*`, `report.*` | `components/layout/StaffLayout*`, `StaffSidebar*`; `routes/RoleGuard*`; `pages/staff/{DashboardOverview,ManageStaff,Reports}*`; `api/staffApi*`, `reportApi*` |
| **Member 8** | Notifications & Digital Marketing | `Notifications`, `Offers` *(uses `Customers.marketingOptIn`)* | `/notifications/*`, `/offers/*`, `/marketing/*` | `notification.*`, `email.service.*`, `offer.*` | `context/NotificationContext*`; `components/public/OfferBanner*`; `pages/public/Offers*`; `pages/customer/Notifications*`; `pages/staff/ManageOffers*`; `api/notificationApi*`, `offerApi*` |
| **Member 9** | System Integration, Testing & Deployment | **Owns `prisma/schema.prisma` & `migrations/`** (all 22 models and their generated join table) | `/health` + integration across `/api/v1/*` | `config/*`, `constants/*`, `middlewares/*`, `utils/*`, `app.js`, `server.js`, `prisma/seed.js`, `tests/*` | Base `App.jsx`, `main.jsx`, `api/axiosClient*`, `routes/*` setup, `.env.example`, build & deployment config |

> **File Naming Convention:** Keep one file per domain in `controllers/`, `services/`, `routes/`, and `validators/` (e.g., `roomBooking.controller.js`, `roomBooking.service.js`, `roomBooking.routes.js`, `roomBooking.validator.js`) so teammates never edit each other's files.

---

## 2. Overlap & Boundary Resolutions

To prevent two members from building the same feature differently, follow these agreed boundaries:

1. **Public Facilities (Member 1 vs. Member 6)**
   - **Member 6** owns the `Facilities` backend CRUD, staff management screen, and the detailed **Restaurant, Bar, Pool & Facilities** pages.
   - **Member 1** owns the **Home**, **About**, **Contact (Google Maps)**, and global navigation, and displays summary cards/links to rooms, halls, facilities, and offers fetched from the shared APIs.

2. **Staff Dashboard Shell vs. Staff Management Tabs (Member 7 vs. Members 2, 3, 4, 5, 6, 8)**
   - **Member 7** owns the **Staff Dashboard shell** (`StaffLayout`, sidebar navigation, role-based access guards, overview dashboard summaries, staff/role management, and business reports).
   - **Members 2, 3, 4, 5, 6, 8** each build their own **staff management page component** (e.g., `ManageRooms`, `ManageRoomBookings`, `ManageHallReservations`, `ManageMenus`, `ManageOffers`, `ManageEnquiries`) that mounts as a route inside Member 7's `StaffLayout`.

3. **Customer CRM vs. Digital Marketing (Member 2 vs. Member 8)**
   - **Member 2** owns customer registration, login, profile (including the `marketingOptIn` flag), enquiry forms, feedback, and complaints.
   - **Member 8** owns `Offers`, promotional banners, in-app notifications, Nodemailer email sending, and sending promotional emails to customers where `marketingOptIn = true`.

4. **Payments vs. Reports (Member 4 vs. Member 7)**
   - **Member 4** owns recording deposits/payments (`Payments` table), calculating booking totals, and showing outstanding balances per booking/reservation.
   - **Member 7** queries `Payments`, `RoomBookings`, and `HallReservations` (read-only aggregation) to generate summary KPIs and business reports.

---

## 3. Hotspot Files (Protected Ownership)

The following shared files are **owned and maintained by Member 9**. Teammates should **not** modify these directly without coordinating with Member 9 via PR:

- `backend/prisma/schema.prisma` & `backend/prisma/migrations/*`
- `backend/package.json` & `frontend/package.json` (and lockfiles)
- `backend/src/app.js`, `backend/src/server.js`, `backend/src/middlewares/*`, `backend/src/config/*`, `backend/src/constants/*`
- `frontend/src/App.jsx`, `frontend/src/api/*` base HTTP client, and root route registry

---

## 4. Cross-Module Service Contracts

To avoid blocking other members during parallel development:

- **Notification Trigger Contract (Member 8 → Members 2, 4, 5)**:
  - Member 8 exposes a shared backend helper:
    ```js
    // backend/src/services/notification.service.js
    async function notifyUser({ userId, title, message, type, sendEmail = true, emailPayload = null })
    ```
  - **Member 9** provides an initial stub of this function in the base setup so **Member 4** (room booking submit/confirm/reject/cancel/payment) and **Member 5** (hall reservation submit/confirm/reject/cancel) can call it immediately without waiting for Member 8.

- **Availability & Conflict Rules (Members 4 & 5)**:
  - Both `roomBooking.service.js` (Member 4) and `hallReservation.service.js` (Member 5) must wrap confirmation inside `prisma.$transaction(...)`, re-verify availability, reject overlaps with `409 Conflict`, and record `decidedById` + `decidedAt`.

---

## 5. Git Branching & Integration Waves

### Branch Naming
- `main` — Stable, production-ready branch (protected; PR review by Member 9).
- `dev` — Active integration branch where all member feature branches are merged and tested first.
- `feat/m<number>-<short-name>` — Module branches (branched from `dev`), e.g.:
  - `feat/m1-public-website`
  - `feat/m2-customer-auth-crm`
  - `feat/m3-room-management`
  - `feat/m4-room-booking-payments`
  - `feat/m5-hall-reservations`
  - `feat/m6-restaurant-facilities`
  - `feat/m7-staff-dashboard-reports`
  - `feat/m8-notifications-marketing`

### Recommended Integration Order (Phase 1 MVP First)
1. **Baseline (Member 9):** Base `package.json`, full 22-model `schema.prisma`, seed script, auth/RBAC middleware, and frontend layouts.
2. **Wave 1:** Member 2 (Auth & Customer Accounts) + Member 1 (Public Layout/Pages) + Member 7 (Staff Dashboard Shell & Roles).
3. **Wave 2:** Member 3 (Rooms) → Member 4 (Room Bookings & Conflict Checks) & Member 5 (Hall Reservations & Conflict Checks).
4. **Wave 3:** Member 6 (Restaurant, Bar & Facilities), Member 8 (Notifications, Emails & Offers), and Member 4/7 (Payments & Reports).
5. **Testing & Deployment (Member 9 + All):** End-to-end Postman tests, RBAC/privacy verification, booking overlap tests, bug fixes, and deployment.
