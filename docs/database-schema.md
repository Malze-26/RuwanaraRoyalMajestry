# Database Schema Blueprint (PostgreSQL + Prisma)

This document defines the **22 core tables** required by the system specification and their primary relationships and data-type conventions.

## Global Schema Conventions

1. **Primary Keys & Foreign Keys**: Every table uses explicit primary keys (`id`) and enforced foreign-key constraints with appropriate `onDelete` rules.
2. **Monetary Types**: All prices, rates, deposits, discounts, and payment amounts **must** use `Decimal` (e.g., `@db.Decimal(10, 2)` or `@db.Decimal(12, 2)`).
3. **Audit Columns**: Include `createdAt`, `updatedAt`, and where status changes occur, `statusUpdatedAt` and `statusUpdatedById` (referencing `Users.id`).
4. **Transactional Safety**: Booking confirmations and room assignments must execute inside `prisma.$transaction(...)`.

---

## Domain Breakdown (22 Tables)

### 1. Users, Roles & Profiles (4 tables)
- **`Roles`**: Role definitions (`CUSTOMER`, `STAFF`, `ADMIN`, or custom staff roles) and permission flags/JSON.
- **`Users`**: Core authentication record (`email`, `passwordHash`, `roleId`, `isActive`, `resetTokenHash`, `resetTokenExpiresAt`, timestamps).
- **`Customers`**: Customer profile linked 1:1 to `Users` (`fullName`, `phone`, `country`, `address`, `marketingOptIn`, etc.).
- **`Staff`**: Staff profile linked 1:1 to `Users` (`fullName`, `employeeCode`, `department`, `position`, `permissions`, etc.).

### 2. Rooms & Room Bookings (4 tables)
- **`Rooms`**: Room inventory/types (`roomNumber` or room type, `title`, `category`, `capacity`, `pricePerNight` Decimal, `description`, `amenities`, `status`).
- **`RoomImages`**: Images belonging to a room (`roomId` FK, `imageUrl`, `isPrimary`, `sortOrder`).
- **`RoomBookings`**: Customer booking requests (`customerId` FK, `roomId` FK, `checkInDate`, `checkOutDate`, `guestCount`, `totalPrice` Decimal, `status`, `specialRequests`, `decidedById` FK -> `Users`, `decidedAt`).
- **`RoomAssignments`**: Operational assignment and check-in/check-out tracking (`bookingId` FK, `roomId` FK, `assignedById` FK -> `Users`, `checkedInAt`, `checkedOutAt`, `notes`).

### 3. Halls & Hall Reservations (5 tables)
- **`Halls`**: Wedding and conference halls (`name`, `type`, `capacity`, `basePrice` Decimal, `description`, `imageUrl`, `isActive`).
- **`HallPackages`**: Predefined event packages (`hallId` FK, `name`, `description`, `price` Decimal, `inclusions`).
- **`HallServices`**: Optional add-on services (`name`, `description`, `price` Decimal, `isActive`).
- **`HallReservations`**: Customer hall reservation requests (`customerId` FK, `hallId` FK, `packageId` FK nullable, `eventType`, `eventDate`, `startTime`, `endTime`, `guestCount`, `totalPrice` Decimal, `status`, `notes`, `decidedById` FK -> `Users`, `decidedAt`). *(Join/selection of `HallServices` can link via reservation services or structured relation.)*
- **`HallVisits`**: Appointments to visit and see a hall before reserving (`visitReference` unique, `customerId` FK, `hallId` FK, `visitDate`, `startTime`, `endTime`, `contactPhone`, `customerNote`, `staffNote`, `status` [REQUESTED / CONFIRMED / VISITED / CANCELLED / NO_SHOW], `handledById` FK -> `Users`). One active visit per hall slot.

### 4. Dining & Facilities (4 tables)
- **`Restaurants`**: Restaurant / bar venues (`name`, `type`, `description`, `openingHours`, `location`, `isActive`).
- **`MenuCategories`**: Menu categories (`restaurantId` FK, `name`, `sortOrder`).
- **`MenuItems`**: Food and beverage items (`categoryId` FK, `name`, `description`, `price` Decimal, `isAvailable`, `imageUrl`).
- **`Facilities`**: Pool, gym, spa, parking, and hotel facilities (`name`, `category`, `description`, `openingHours`, `imageUrl`, `isActive`).

### 5. Marketing, Notifications, Payments & Support (6 tables)
- **`Offers`**: Promotional offers and discounts (`title`, `description`, `discountType`, `discountValue` Decimal, `promoCode`, `validFrom`, `validTo`, `isActive`).
- **`Notifications`**: In-app & email notification log (`userId` FK, `title`, `message`, `type`, `isRead`, `emailSent`, `createdAt`).
- **`Payments`**: Deposits and payments linked to either a room booking or hall reservation (`customerId` FK, `roomBookingId` FK nullable, `hallReservationId` FK nullable, `amount` Decimal, `paymentType` [DEPOSIT / PARTIAL / FULL], `paymentMethod`, `paymentStatus`, `referenceNo`, `recordedById` FK -> `Users`, `paidAt`).
- **`Enquiries`**: Visitor/customer enquiries (`customerId` FK nullable, `name`, `email`, `phone`, `subject`, `message`, `status`, `handledById` FK -> `Users`, `replyMessage`, `repliedAt`).
- **`Feedback`**: Customer reviews/ratings (`customerId` FK, `roomBookingId` FK nullable, `hallReservationId` FK nullable, `rating`, `comment`, `isPublished`, `createdAt`).
- **`Complaints`**: Customer complaints and resolution tracking (`customerId` FK, `subject`, `description`, `status`, `resolutionNotes`, `handledById` FK -> `Users`, `resolvedAt`).
