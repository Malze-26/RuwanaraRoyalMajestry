/**
 * Prisma Database Seed Script — Ruwanara Royal Majestry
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
  console.log('Seeding Ruwanara Royal Majestry database...');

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
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@ruwanararoyalmajestry.com';
  // Never create a production admin with a well-known password
  if (!process.env.SEED_ADMIN_PASSWORD && process.env.NODE_ENV === 'production') {
    throw new Error('Set SEED_ADMIN_PASSWORD before seeding a production database.');
  }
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
  // 3. Seed Sample Rooms & Images
  const sampleRooms = [
    {
      roomNumber: '101',
      title: 'Royal Deluxe King Room',
      category: 'Deluxe',
      capacity: 2,
      bedType: 'King Bed',
      pricePerNight: '25000.00',
      description: 'Spacious deluxe room with garden view, air conditioning, Wi-Fi, and private balcony.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Mini Bar', 'Balcony', 'Smart TV'],
      status: 'AVAILABLE',
      imageUrl: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80',
      caption: 'Royal Deluxe King Room Interior',
    },
    {
      roomNumber: '102',
      title: 'Garden View Standard Twin',
      category: 'Standard',
      capacity: 2,
      bedType: 'Twin Beds',
      pricePerNight: '16500.00',
      description: 'Cozy ground-floor room overlooking the tropical courtyard garden, ideal for short stays and business travelers.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Tea/Coffee Maker', 'Work Desk'],
      status: 'AVAILABLE',
      imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80',
      caption: 'Twin Bedroom with Garden Light',
    },
    {
      roomNumber: '108',
      title: 'Courtyard Classic Double',
      category: 'Standard',
      capacity: 2,
      bedType: 'Double Bed',
      pricePerNight: '15000.00',
      description: 'Comfortable classic room near the main lobby and restaurant wing with warm wooden finishes.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Hot Water', 'Smart TV'],
      status: 'MAINTENANCE',
      imageUrl: 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=900&q=80',
      caption: 'Courtyard Classic Double Room',
    },
    {
      roomNumber: '201',
      title: 'Royal Heritage Deluxe Double',
      category: 'Deluxe',
      capacity: 2,
      bedType: 'Queen Bed',
      pricePerNight: '24000.00',
      description: 'Elegantly furnished deluxe room featuring warm timber accents, rain shower, and private seating area.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Mini Bar', 'Rain Shower', 'Smart TV'],
      status: 'AVAILABLE',
      imageUrl: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
      caption: 'Queen Bed and Lounge Corner',
    },
    {
      roomNumber: '205',
      title: 'Poolside Premier Deluxe',
      category: 'Deluxe',
      capacity: 3,
      bedType: 'King Bed',
      pricePerNight: '28500.00',
      description: 'Spacious poolside room with direct terrace access, plush king bedding, and complimentary breakfast.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Pool Access', 'Balcony', 'Mini Bar', 'Safe'],
      status: 'AVAILABLE',
      imageUrl: '/images/hotel/pool-building-balconies.jpg',
      caption: 'Poolside Premier Balcony View',
    },

    {
      roomNumber: '301',
      title: 'Majestry Executive Suite',
      category: 'Suite',
      capacity: 4,
      bedType: 'King Bed + Sofa Bed',
      pricePerNight: '42000.00',
      description: 'Expansive corner suite with separate living lounge, panoramic balcony, luxury bathtub, and personalized butler service.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Living Lounge', 'Bathtub', 'Private Balcony', 'Espresso Machine', 'Mini Bar'],
      status: 'AVAILABLE',
      imageUrl: '/images/hotel/suite-lounge-room.jpg',
      caption: 'Majestry Executive Suite Interior & Lounge',
    },
    {
      roomNumber: '304',
      title: 'Royal Family Residence Suite',
      category: 'Suite',
      capacity: 5,
      bedType: '2 Queen Beds',
      pricePerNight: '48000.00',
      description: 'Two-zone family suite designed for group and wedding guests, complete with dining nook and garden veranda.',
      amenities: ['Wi-Fi', 'Air Conditioning', 'Dining Area', 'Veranda', 'Smart TV', 'Mini Bar'],
      status: 'OCCUPIED',
      imageUrl: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80',
      caption: 'Spacious Family Residence Suite',
    },
  ];

  for (const roomData of sampleRooms) {
    const { imageUrl, caption, ...roomFields } = roomData;

    const room = await prisma.room.upsert({
      where: { roomNumber: roomFields.roomNumber },
      update: {
        ...roomFields,
        isActive: true,
      },
      create: {
        ...roomFields,
        isActive: true,
        images: {
          create: [
            {
              imageUrl,
              caption,
              isPrimary: true,
              sortOrder: 1,
            },
          ],
        },
      },
    });

    // Sync full multi-photo gallery for each room (primary + authentic hotel/pool/balcony views)
    const secondaryByRoom = {
      '101': [
        { imageUrl: '/images/hotel/guest-room.jpg', caption: 'Deluxe Room Seating & Interior', sortOrder: 2 },
        { imageUrl: '/images/hotel/pool-courtyard.jpg', caption: 'Garden & Courtyard View', sortOrder: 3 },
      ],
      '102': [
        { imageUrl: '/images/hotel/pool-courtyard.jpg', caption: 'Courtyard Garden Terrace', sortOrder: 2 },
        { imageUrl: '/images/hotel/exterior-facade-signage.jpg', caption: 'Hotel Main Entrance', sortOrder: 3 },
      ],
      '108': [
        { imageUrl: '/images/hotel/guest-room.jpg', caption: 'Classic Guest Room View', sortOrder: 2 },
      ],
      '201': [
        { imageUrl: '/images/hotel/suite-lounge-room.jpg', caption: 'Lounge & Desk Corner', sortOrder: 2 },
        { imageUrl: '/images/hotel/pool-view.jpg', caption: 'Pool View From Terrace', sortOrder: 3 },
      ],
      '205': [
        { imageUrl: '/images/hotel/pool-view.jpg', caption: 'Courtyard Swimming Pool', sortOrder: 2 },
        { imageUrl: '/images/hotel/night-pool.jpg', caption: 'Evening Poolside Ambience', sortOrder: 3 },
        { imageUrl: '/images/hotel/guest-room.jpg', caption: 'Poolside Guest Interior', sortOrder: 4 },
      ],
      '301': [
        { imageUrl: '/images/hotel/pool-building-balconies.jpg', caption: 'Private Balcony Overlooking Pool', sortOrder: 2 },
        { imageUrl: '/images/hotel/night-pool.jpg', caption: 'Evening Courtyard View', sortOrder: 3 },
        { imageUrl: '/images/hotel/exterior-facade-signage.jpg', caption: 'Ruwanara Royal Majestry', sortOrder: 4 },
      ],
      '304': [
        { imageUrl: '/images/hotel/suite-lounge-room.jpg', caption: 'Family Suite Lounge Area', sortOrder: 2 },
        { imageUrl: '/images/hotel/pool-building-balconies.jpg', caption: 'Poolside Balconies', sortOrder: 3 },
      ],
    };

    const fullImages = [
      { imageUrl, caption, isPrimary: true, sortOrder: 1 },
      ...(secondaryByRoom[room.roomNumber] || []).map((img) => ({ ...img, isPrimary: false })),
    ];

    await prisma.roomImage.deleteMany({ where: { roomId: room.id } });
    await prisma.roomImage.createMany({
      data: fullImages.map((img) => ({ ...img, roomId: room.id })),
    });
  }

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
