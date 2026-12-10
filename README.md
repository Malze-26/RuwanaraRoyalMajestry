# Ruwanara Royal Majestry — Hotel Website & Integrated Booking Management System

A full-stack hotel website and integrated booking management platform enabling local and foreign customers to explore hotel services, request room bookings, and reserve wedding or conference halls, paired with a role-based staff dashboard to manage reservations, operations, payments, and customer communications.

---

## Table of Contents

- [1. System Overview](#1-system-overview)
- [2. User Roles](#2-user-roles)
- [3. Technology Stack](#3-technology-stack)
- [4. Repository Structure](#4-repository-structure)
- [5. Core Business & Security Rules](#5-core-business--security-rules)
- [6. Development Roadmap](#6-development-roadmap)
- [7. Getting Started](#7-getting-started)
- [8. Team Workflow & Conventions](#8-team-workflow--conventions)
- [9. Documentation](#9-documentation)

---

## 1. System Overview

The system connects two main interfaces to a single shared backend and PostgreSQL database:

1. **Customer-Facing Website & Account Portal**
   - Public pages: Home, hotel information, rooms, wedding/conference halls, restaurant & bar, pool & facilities, offers, and contact (with map integration).
   - Customer account: Registration, login, profile management, password reset, booking history, notifications, and feedback.
   - Booking & reservation flows: Room search by dates and guest count, price calculation, hall/package browsing, availability checks, request submission, and status tracking.
2. **Staff & Admin Management Dashboard**
   - Manage rooms, room bookings, halls, hall reservations, customers, menus, facilities, offers, enquiries, payments, and basic business reports.
   - Marketing & CRM: Promotions, customer profiles, enquiry history, reviews, and opted-in promotional emails.
   - In-app & email notifications for requests, confirmations, rejections, changes, cancellations, and payments.

---

## 2. User Roles

| Role | Primary Responsibilities |
| :--- | :--- |
| **Website Visitor** | Browse hotel details, rooms, halls, restaurant menus, facilities, and offers. |
| **Registered Customer** | Manage profile, submit room bookings and hall reservations, track statuses, view own payment records, and submit feedback/enquiries. |
| **Hotel Staff** | Review and confirm/reject bookings and reservations, assign rooms, handle enquiries, and record deposits/payments according to assigned permissions. |
| **Administrator** | Manage staff accounts, roles/permissions, website content, hotel services, and system settings. |

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js, Tailwind CSS |
| **Backend** | Node.js, Express.js |
| **Database** | PostgreSQL |
| **ORM** | Prisma |
| **Authentication** | JWT (JSON Web Tokens), bcrypt |
| **Email Service** | Nodemailer |
| **Maps** | Google Maps API / Map Embed |
| **API Testing** | Postman |
| **Version Control** | Git & GitHub |

---

## 4. Repository Structure

```text
RuwanaraRoyalMajestry/
├── backend/                     # Node.js + Express.js + Prisma REST API
│   ├── prisma/
│   │   ├── migrations/          # Prisma database migrations
│   │   ├── schema.prisma        # Full 22-table PostgreSQL Prisma schema
│   │   └── seed.js              # Initial roles, admin, and sample hotel data seeder
│   ├── src/
│   │   ├── config/              # Environment, database, JWT, mailer, CORS config
│   │   ├── constants/           # Roles, permissions, booking & payment statuses
│   │   ├── controllers/         # HTTP request/response handlers per module
│   │   ├── middlewares/         # Auth, RBAC authorization, validation, error handler
│   │   ├── routes/              # REST API routes (/api/v1/...)
│   │   ├── services/            # Business logic, DB transactions, conflict checks
│   │   ├── utils/               # Hashing, date-overlap helpers, response formatters
│   │   ├── validators/          # Input validation schemas
│   │   ├── app.js               # Express app configuration
│   │   └── server.js            # Server entry point
│   ├── package.json             # Backend dependencies and scripts
│   ├── tests/                   # Unit and integration tests
│   ├── .env.example             # Backend environment variable template
│   └── README.md                # Backend setup and conventions
│
├── frontend/                    # React.js + Tailwind CSS Application
│   ├── public/
│   │   └── assets/              # Static images, icons, logos
│   ├── src/
│   │   ├── api/                 # API client and endpoint wrappers
│   │   ├── components/
│   │   │   ├── common/          # Reusable UI components
│   │   │   ├── layout/          # Public, customer, and staff dashboard layouts
│   │   │   ├── public/          # Room cards, hall packages, menus, offers
│   │   │   └── dashboard/       # Staff management panels and modals
│   │   ├── context/             # React context providers (Auth, Notifications)
│   │   ├── hooks/               # Custom React hooks
│   │   ├── pages/
│   │   │   ├── public/          # Public website pages
│   │   │   ├── auth/            # Login, register, password reset
│   │   │   ├── customer/        # Customer portal pages
│   │   │   └── staff/           # Staff & admin dashboard pages
│   │   ├── routes/              # Route definitions & role-based route guards
│   │   ├── utils/               # Formatters and helper utilities
│   │   ├── App.jsx              # Root application component
│   │   └── main.jsx             # React entry point
│   ├── package.json             # Frontend dependencies and scripts
│   ├── .env.example             # Frontend environment variable template
│   └── README.md                # Frontend setup and conventions
│
├── docs/                        # System architecture & shared team specifications
│   ├── architecture.md          # Architecture, booking rules, and security guidelines
│   ├── database-schema.md       # Blueprint of all 22 core database tables
│   └── api-endpoints.md         # REST API contract for frontend/backend alignment
│
├── postman/                     # Shared Postman collections & environments
├── .editorconfig                # Consistent editor formatting rules
├── .gitignore                   # Git ignore rules
└── README.md                    # Project overview (this file)
```

---

## 5. Core Business & Security Rules

All implementations across `backend/` and `frontend/` must enforce the following rules:

1. **Pending Until Confirmed**: Every submitted room booking or hall reservation starts in a `PENDING` state until authorized hotel staff confirm it.
2. **Double-Check Availability**: Availability must be re-verified inside a database transaction immediately before confirming any room booking or hall reservation.
3. **No Overlapping Confirmed Bookings**: Prevent overlapping confirmed bookings for the same room and overlapping confirmed reservations for the same hall.
4. **Customer Data Isolation**: Customers may only access their own bookings, reservations, notifications, and payment records.
5. **Role-Based Access Control (RBAC)**: Staff and admin endpoints must verify JWT authentication and assigned role/permission grants.
6. **Financial Precision**: Store all prices, deposits, and payment amounts using exact decimal data types (never floating-point).
7. **Password & Input Security**: Hash passwords with `bcrypt`; never store plain-text passwords. Validate all inputs on the backend.
8. **Audit Trail**: Record status changes with timestamps and the responsible user ID.

---

## 6. Development Roadmap

- **Phase 1 — Must Implement (MVP)**
  - Public website, customer accounts, room management & booking, hall reservations, staff dashboard, booking decisions (confirm/reject), notifications, and shared PostgreSQL database.
- **Phase 2 — Next**
  - Offers, enquiries, feedback, payment records & balances, room assignments, check-in/check-out tracking, granular staff permissions, and basic business reports.
- **Phase 3 — Future Enhancements**
  - Online card payments, WhatsApp notifications, multi-language support, restaurant table reservations, loyalty points, chatbot, and advanced analytics.

---

## 7. Getting Started

### Prerequisites

- Node.js (LTS v20+ recommended)
- PostgreSQL (v15+ recommended)
- Git & Postman

### Environment Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Malze-26/RuwanaraRoyalMajestry.git
   cd RuwanaraRoyalMajestry
   ```
2. Configure environment variables:
   - Copy `backend/.env.example` to `backend/.env` and fill in your PostgreSQL, JWT, and SMTP credentials.
   - Copy `frontend/.env.example` to `frontend/.env` and configure the API base URL and Google Maps key.
3. Follow the module-specific instructions in [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md) once dependencies are initialized.

---

## 8. Team Workflow & Conventions

- **Branching Strategy**:
  - `main`: Stable production-ready branch.
  - `dev`: Active integration branch where module feature branches are merged and tested before promoting to `main`.
  - Feature branches (branched from `dev`):
    - `feat/m<N>-<module-name>` per assigned member module (e.g., `feat/m4-room-booking-payments`)
    - `feat/be-<feature-name>` or `feat/fe-<feature-name>` for split backend/frontend tasks
    - `fix/<scope>-<issue>` for bug fixes
- **Pull Requests**:
  - Keep frontend and backend PRs scoped to a single feature or module.
  - Update [docs/api-endpoints.md](docs/api-endpoints.md) and export updated collections to `postman/` whenever API contracts change.
  - Never commit `.env` files, `node_modules/`, or secret keys.

---

## 9. Documentation

- [Team Ownership & Integration Guide (9 Members)](docs/team-ownership.md)
- [System Architecture & Rules](docs/architecture.md)
- [Database Schema Blueprint (22 Tables)](docs/database-schema.md)
- [API Endpoints Contract](docs/api-endpoints.md)
- [Backend Guide](backend/README.md)
- [Frontend Guide](frontend/README.md)
