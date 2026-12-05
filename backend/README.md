# Backend — Node.js + Express.js + Prisma API

REST API powering the public hotel website, customer account portal, booking/reservation engine, notifications, and staff management dashboard.

## Setup (For Backend Developers)

1. Install dependencies inside `backend/`:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your PostgreSQL connection string and secrets. For shared team development, use the team's Neon PostgreSQL connection string as `DATABASE_URL`; keep it in your local `.env` only and never commit or post it in chat.
3. Review the 22 models in `prisma/schema.prisma` (already scaffolded from [docs/database-schema.md](../docs/database-schema.md)).
4. Validate and generate Prisma Client. Apply migrations only to a local development database; for the shared Neon database, Member 9 coordinates and applies migrations after merging schema changes into `dev`:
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

### Shared Neon Database

Create one Neon PostgreSQL project for the team and give each developer access through Neon. Each member stores the connection string in their own `backend/.env`; never commit it. Use the direct connection string with SSL enabled (`sslmode=require`) for Prisma migrations and local development.

The Prisma schema and migrations are owned by Member 9. Do not create tables manually or run `prisma db push` against the shared database. If a feature needs a new table or schema change, coordinate it with Member 9 and include the Prisma schema/migration change in the agreed integration PR. Only the schema owner should apply shared-database migrations after the related PR is merged into `dev`.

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
