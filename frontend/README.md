# Frontend — React.js + Tailwind CSS

Web interface for public visitors, registered customers, and hotel staff/administrators.

## Setup (For Frontend Developers)

1. Install dependencies inside `frontend/`:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure `VITE_API_BASE_URL` and `VITE_GOOGLE_MAPS_API_KEY`.
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Align API calls with [docs/api-endpoints.md](../docs/api-endpoints.md) and register pages in `src/routes/AppRoutes.jsx` (see [docs/team-ownership.md](../docs/team-ownership.md)).

## Folder Responsibilities

| Folder | Purpose |
| :--- | :--- |
| `public/assets/` | Static images, hotel logos, and icons |
| `src/api/` | Centralized HTTP client (with JWT interceptor) and domain API modules |
| `src/components/common/` | Reusable UI primitives (modals, data tables, status badges, loaders) |
| `src/components/layout/` | Public navbar/footer, Customer portal layout, Staff dashboard sidebar/topbar |
| `src/components/public/` | Room/hall cards, availability search bars, restaurant menu views, offer banners |
| `src/components/dashboard/` | Booking confirmation/rejection modals, payment forms, room assignment widgets |
| `src/context/` | Global state (`AuthContext`, `NotificationContext`) |
| `src/hooks/` | Custom hooks (`useAuth`, `useDebounce`, etc.) |
| `src/pages/public/` | Home, About, Rooms, Halls, Restaurant & Bar, Pool & Facilities, Offers, Contact |
| `src/pages/auth/` | Login, Register, Forgot Password, Reset Password |
| `src/pages/customer/` | Profile, Booking History, Hall Reservations, Notifications, Feedback |
| `src/pages/staff/` | Dashboard Overview, Bookings, Halls, Rooms, Customers, Menus, Offers, Payments, Reports, Staff/Settings |
| `src/routes/` | Route definitions and `ProtectedRoute` / `RoleGuard` wrappers |
| `src/utils/` | Currency, date formatting, and status helper functions |
