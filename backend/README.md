# Backend — Node.js + Express.js + Prisma API

REST API powering the public hotel website, customer account portal, booking/reservation engine, notifications, and staff management dashboard.

## Setup (For Backend Developers)

1. Install dependencies inside `backend/`:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your local PostgreSQL connection string and secrets.
3. Review the 22 models in `prisma/schema.prisma` (already scaffolded from [docs/database-schema.md](../docs/database-schema.md)).
4. Validate, generate Prisma Client, migrate, and seed:
   ```bash
   npx prisma validate
   npx prisma generate
   npx prisma migrate dev --name init
   npm run prisma:seed
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

## Folder Responsibilities

| Folder | Purpose |
| :--- | :--- |
| `prisma/` | Prisma schema, versioned SQL migrations, and seed script |
| `src/config/` | Environment validation, Prisma client instance, JWT & Nodemailer setup |
| `src/constants/` | Shared enums/constants (roles, permissions, booking/payment statuses) |
| `src/controllers/` | Parse HTTP requests, call services, return standardized JSON responses |
| `src/middlewares/` | `authenticate` (JWT), `authorize` (RBAC), request validation, global error handler |
| `src/routes/` | Express routers mounted under `/api/v1` |
| `src/services/` | Core business logic, Prisma `$transaction` blocks, date/time overlap checks, email triggers |
| `src/utils/` | Password hashing, date range conflict helpers, response wrappers |
| `src/validators/` | Request body/query/param validation schemas |
| `tests/` | Unit and integration tests (conflict checks, auth, RBAC) |
