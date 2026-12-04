/**
 * Prisma Database Seed Script — Ruwanara Royal Majesty
 *
 * Prerequisites inside backend/:
 *   npm install @prisma/client bcryptjs
 *   npx prisma migrate dev --name init
 *   node prisma/seed.js   (or configure "prisma": { "seed": "node prisma/seed.js" } in package.json)
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Ruwanara Royal Majesty database...');

  // 1. Seed Roles
  const customerRole = await prisma.role.upsert({
    where: { name: 'CUSTOMER' },
    update: {},
    create: {
      name: 'CUSTOMER',
      description: 'Registered customer with access to own bookings, reservations, payments, and feedback',
      permissions: {
        canBookRooms: true,
        canReserveHalls: true,
        canSubmitFeedback: true,
      },
    },
  });

  const staffRole = await prisma.role.upsert({
    where: { name: 'STAFF' },
    update: {},
    create: {
      name: 'STAFF',
      description: 'Hotel staff managing bookings, reservations, rooms, menus, enquiries, and payments',
      permissions: {
        manageRooms: true,
        manageBookings: true,
        manageHalls: true,
        manageReservations: true,
        manageMenus: true,
        manageFacilities: true,
        manageEnquiries: true,
        recordPayments: true,
        viewReports: true,
        manageStaff: false,
      },
    },
  });

  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: {
      name: 'ADMIN',
      description: 'System administrator with full access to staff, content, services, and settings',
      permissions: {
        all: true,
      },
    },
  });

  // 2. Seed Default Administrator
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@ruwanararoyalmajesty.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
      staff: {
        create: {
          employeeCode: 'EMP-001',
          firstName: 'System',
          lastName: 'Administrator',
          phone: '+94 11 000 0000',
          department: 'Administration',
          position: 'General Manager',
        },
      },
    },
  });

  // 3. Seed Sample Room & Images
  await prisma.room.upsert({
    where: { roomNumber: '101' },
    update: {},
    create: {
      roomNumber: '101',
      title: 'Royal Deluxe King Room',
      category: 'Deluxe',
      capacity: 2,
      bedType: 'King Bed',
      pricePerNight: '25000.00',
      description: 'Spacious deluxe room with garden view, air conditioning, Wi-Fi, and private balcony.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Mini Bar', 'Balcony', 'Smart TV'],
      status: 'AVAILABLE',
      images: {
        create: [
          {
            imageUrl: '/assets/rooms/deluxe-101-main.jpg',
            caption: 'Royal Deluxe King Room Interior',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
    },
  });

  // 4. Seed Sample Hall, Package & Service
  const grandBallroom = await prisma.hall.upsert({
    where: { name: 'Grand Royal Ballroom' },
    update: {},
    create: {
      name: 'Grand Royal Ballroom',
      type: 'WEDDING',
      capacity: 350,
      basePrice: '250000.00',
      description: 'Elegant pillarless ballroom ideal for weddings, receptions, and grand banquets.',
      amenities: ['Stage & Lighting', 'Sound System', 'Bridal Suite', 'Central A/C'],
      imageUrl: '/assets/halls/grand-ballroom.jpg',
    },
  });

  const existingPackage = await prisma.hallPackage.findFirst({
    where: { hallId: grandBallroom.id, name: 'Gold Wedding Package' },
  });
  if (!existingPackage) {
    await prisma.hallPackage.create({
      data: {
        hallId: grandBallroom.id,
        name: 'Gold Wedding Package',
        description: 'Full-day ballroom hire with welcome drinks, 3-course buffet, and floral decor.',
        price: '450000.00',
        inclusions: ['Welcome Drink', '3-Course Buffet', 'Basic Floral Decor', 'Sound & Mic'],
      },
    });
  }

  await prisma.hallService.upsert({
    where: { name: 'Live Band & DJ Setup' },
    update: {},
    create: {
      name: 'Live Band & DJ Setup',
      description: 'Professional sound engineer, DJ booth, and stage lighting rig.',
      price: '45000.00',
    },
  });

  // 5. Seed Sample Restaurant & Facility
  const existingRestaurant = await prisma.restaurant.findUnique({
    where: { name: 'The Royal Pavilion Restaurant' },
  });
  if (!existingRestaurant) {
    await prisma.restaurant.create({
      data: {
        name: 'The Royal Pavilion Restaurant',
        type: 'RESTAURANT',
        description: 'All-day fine dining featuring Sri Lankan specialties and international cuisine.',
        openingHours: '06:30 AM - 10:30 PM',
        location: 'Ground Floor, Main Wing',
        categories: {
          create: [
            {
              name: 'Main Courses',
              sortOrder: 1,
              items: {
                create: [
                  {
                    name: 'Royal Sri Lankan Rice & Curry',
                    description: 'Traditional fragrant rice served with authentic local curries and accompaniments.',
                    price: '3200.00',
                    dietaryTags: ['Local Specialty'],
                  },
                ],
              },
            },
          ],
        },
      },
    });
  }

  await prisma.facility.upsert({
    where: { name: 'Infinity Swimming Pool' },
    update: {},
    create: {
      name: 'Infinity Swimming Pool',
      category: 'POOL',
      description: 'Outdoor temperature-controlled infinity pool with poolside bar service.',
      openingHours: '07:00 AM - 08:00 PM',
      location: 'Courtyard Terrace',
    },
  });

  console.log('Seed completed:', {
    roles: [customerRole.name, staffRole.name, adminRole.name],
    adminEmail: adminUser.email,
  });
}

main()
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
