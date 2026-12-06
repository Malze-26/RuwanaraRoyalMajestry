/**
 * Idempotent Public Website & Authentic Hotel Details Seeder — Ruwanara Royal Majestry
 * Based on real property details (Negombo Road, Dampelessa, Narammala, Sri Lanka).
 *
 * Usage:
 *   cd backend
 *   node prisma/seed-public.js
 */

const bcrypt = require('bcryptjs');
const prisma = require('../src/config/db');

async function seedHotelAndAbout(adminUserId) {
  await prisma.hotelInfo.upsert({
    where: { id: 1 },
    update: {
      name: 'Ruwanara Royal Majestry',
      tagline: 'Peaceful Luxury Stays, Poolside Dining & Grand Celebrations in Narammala, Sri Lanka',
      address: 'Negombo Road, Dampelessa, Ambagahagedara, Narammala 60100',
      city: 'Narammala (Kurunegala District)',
      country: 'Sri Lanka',
      phone1: '+94 77 748 3977',
      phone2: '+94 37 224 9100',
      email: 'reservations@ruwanararoyalmajestry.com',
      mapEmbedUrl:
        'https://www.google.com/maps?q=Ruwanara+Royal+Majestry,+Negombo+Road,+Dampelessa,+Narammala,+Sri+Lanka&output=embed',
      checkInTime: '12:00',
      checkOutTime: '11:00',
      logoUrl: '/assets/logo.png',
      updatedById: adminUserId,
    },
    create: {
      id: 1,
      name: 'Ruwanara Royal Majestry',
      tagline: 'Peaceful Luxury Stays, Poolside Dining & Grand Celebrations in Narammala, Sri Lanka',
      address: 'Negombo Road, Dampelessa, Ambagahagedara, Narammala 60100',
      city: 'Narammala (Kurunegala District)',
      country: 'Sri Lanka',
      phone1: '+94 77 748 3977',
      phone2: '+94 37 224 9100',
      email: 'reservations@ruwanararoyalmajestry.com',
      mapEmbedUrl:
        'https://www.google.com/maps?q=Ruwanara+Royal+Majestry,+Negombo+Road,+Dampelessa,+Narammala,+Sri+Lanka&output=embed',
      checkInTime: '12:00',
      checkOutTime: '11:00',
      logoUrl: '/assets/logo.png',
      updatedById: adminUserId,
    },
  });

  await prisma.aboutContent.upsert({
    where: { id: 1 },
    update: {
      title: 'Tranquil Resort Elegance Along Negombo Road, Narammala',
      overview:
        'Located in Dampelessa, Narammala — just 50 km from Bandaranaike International Airport (Colombo) — Ruwanara Royal Majestry offers a serene, family-friendly escape in Sri Lanka’s North Western Province. Guests enjoy air-conditioned rooms with pool or garden balconies, a year-round outdoor swimming pool with kids’ pool, an on-site multi-cuisine restaurant and pool bar, and grand wedding & banquet halls.',
      history:
        'Created to welcome both international travelers en route through the Cultural Triangle and local families celebrating life’s milestones, Ruwanara Royal Majestry combines warm Sri Lankan hospitality, lush courtyard gardens, and spacious banquet venues under one roof.',
      vision:
        'To be the premier boutique hotel and wedding destination in the Kurunegala District, known for spotless rooms, gracious 24-hour service, and memorable celebrations.',
      mission:
        'Deliver effortless online room bookings and hall reservations, authentic Sri Lankan, Indian, Asian, and seafood dining, and genuine comfort for solo guests, couples, and families alike.',
      imageUrl: '/images/hotel/exterior-facade-signage.jpg',
      updatedById: adminUserId,
    },
    create: {
      id: 1,
      title: 'Tranquil Resort Elegance Along Negombo Road, Narammala',
      overview:
        'Located in Dampelessa, Narammala — just 50 km from Bandaranaike International Airport (Colombo) — Ruwanara Royal Majestry offers a serene, family-friendly escape in Sri Lanka’s North Western Province. Guests enjoy air-conditioned rooms with pool or garden balconies, a year-round outdoor swimming pool with kids’ pool, an on-site multi-cuisine restaurant and pool bar, and grand wedding & banquet halls.',
      history:
        'Created to welcome both international travelers en route through the Cultural Triangle and local families celebrating life’s milestones, Ruwanara Royal Majestry combines warm Sri Lankan hospitality, lush courtyard gardens, and spacious banquet venues under one roof.',
      vision:
        'To be the premier boutique hotel and wedding destination in the Kurunegala District, known for spotless rooms, gracious 24-hour service, and memorable celebrations.',
      mission:
        'Deliver effortless online room bookings and hall reservations, authentic Sri Lankan, Indian, Asian, and seafood dining, and genuine comfort for solo guests, couples, and families alike.',
      imageUrl: '/images/hotel/exterior-facade-signage.jpg',
      updatedById: adminUserId,
    },
  });
}

async function seedHeroSlides() {
  const slides = [
    {
      title: 'Welcome to Ruwanara Royal Majestry',
      subtitle:
        'Peaceful luxury stays, poolside dining & grand celebrations along Negombo Road, Dampelessa, Narammala — only 50 km from Colombo Airport.',
      imageUrl: '/images/hotel/exterior-facade-signage.jpg',
      buttonText: 'Explore Rooms & Suites',
      buttonLink: '/rooms',
      displayOrder: 1,
      isActive: true,
    },
    {
      title: 'Courtyard Pool & Private Balcony Suites',
      subtitle:
        'Unwind by our year-round outdoor swimming pool and kids’ pool surrounded by sun loungers and three-story balcony rooms.',
      imageUrl: '/images/hotel/pool-building-balconies.jpg',
      buttonText: 'Discover Facilities',
      buttonLink: '/facilities',
      displayOrder: 2,
      isActive: true,
    },
    {
      title: 'Grand Weddings & Royal Banquets',
      subtitle:
        'Celebrate inside our crystal-chandelier ballrooms with Kandyan Wes dancers, bespoke lighting, and Silver, Gold & Platinum per-plate packages.',
      imageUrl: '/images/hotel/ballroom-warm-gold.jpg',
      buttonText: 'Reserve a Banquet Hall',
      buttonLink: '/halls',
      displayOrder: 3,
      isActive: true,
    },
    {
      title: 'Spacious Rooms & Executive Suites',
      subtitle:
        'Air-conditioned suites featuring private lounge seating, work desks, mini fridges, flat-screen TVs, and serene pool or garden views.',
      imageUrl: '/images/hotel/suite-lounge-room.jpg',
      buttonText: 'Check Room Availability',
      buttonLink: '/rooms',
      displayOrder: 4,
      isActive: true,
    },
    {
      title: 'Starlit Poolside Dining & Evening Ambience',
      subtitle:
        'Savour Sri Lankan, Indian, Asian, and seafood specialties paired with refreshing cocktails by our illuminated courtyard pool.',
      imageUrl: '/images/hotel/night-pool.jpg',
      buttonText: 'View Seasonal Offers',
      buttonLink: '/offers',
      displayOrder: 5,
      isActive: true,
    },
  ];

  await prisma.heroSlides.deleteMany({});
  await prisma.heroSlides.createMany({ data: slides });
}

async function seedHighlights() {
  const highlights = [
    {
      title: 'Pool & Garden View Rooms',
      description:
        'Air-conditioned Standard King, Deluxe Double/Twin, Comfort Triple, and Executive Suites with lounge seating, desks, mini fridge, and balconies.',
      icon: 'bed',
      imageUrl: '/images/hotel/suite-lounge-room.jpg',
      linkUrl: '/rooms',
      displayOrder: 1,
      isActive: true,
    },
    {
      title: 'Wedding & Banquet Halls',
      description:
        'Crystal-chandelier ballrooms with Kandyan Wes dancers, custom LED mood lighting, Silver/Gold/Platinum packages, and Poruwa setups.',
      icon: 'calendar',
      imageUrl: '/images/hotel/kandyan-wes-dancers.jpg',
      linkUrl: '/halls',
      displayOrder: 2,
      isActive: true,
    },
    {
      title: 'Local, Indian, Asian & Seafood Dining',
      description:
        'Family-friendly restaurant and formal banquet dining serving Sri Lankan, Indian, Asian & seafood dishes plus poolside refreshments.',
      icon: 'utensils',
      imageUrl: '/images/hotel/banquet-table-decor.jpg',
      linkUrl: '/dining',
      displayOrder: 3,
      isActive: true,
    },
    {
      title: 'Year-Round Pool & Kids’ Pool',
      description:
        'Relax on our sun deck beside the central outdoor swimming pool, kids’ splash area, hanging swing chair, and pool-facing balconies.',
      icon: 'pool',
      imageUrl: '/images/hotel/pool-building-balconies.jpg',
      linkUrl: '/facilities',
      displayOrder: 4,
      isActive: true,
    },
    {
      title: '24-Hour Front Desk & Airport Shuttle',
      description:
        'Convenient 50 km access to Bandaranaike International Airport with paid transfers, currency exchange, and 24-hour room service.',
      icon: 'car',
      imageUrl: '/images/hotel/exterior-facade-signage.jpg',
      linkUrl: '/contact',
      displayOrder: 5,
      isActive: true,
    },
    {
      title: 'Evening Galas & Seasonal Offers',
      description:
        'Host batch reunions, corporate nights, and holiday getaways with vibrant ballroom lighting and exclusive Sri Lankan promo codes.',
      icon: 'star',
      imageUrl: '/images/hotel/ballroom-blue-lighting.jpg',
      linkUrl: '/offers',
      displayOrder: 6,
      isActive: true,
    },
  ];

  await prisma.homeHighlights.deleteMany({});
  await prisma.homeHighlights.createMany({ data: highlights });
}

async function seedGallery(adminUserId) {
  await prisma.galleryImages.deleteMany({});

  await prisma.galleryImages.createMany({
    data: [
      {
        title: 'Ruwanara Royal Majestry — Main Entrance',
        imageUrl: '/images/hotel/exterior-facade-signage.jpg',
        altText: 'Ruwanara Royal Majestry hotel facade and signage on Negombo Road, Dampelessa',
        category: 'HOTEL',
        displayOrder: 1,
        uploadedById: adminUserId,
      },
      {
        title: 'Colonnaded Hotel Exterior',
        imageUrl: '/assets/halls/hotel-facade.jpg',
        altText: 'Illuminated colonnaded exterior of Ruwanara Royal Majestry',
        category: 'HOTEL',
        displayOrder: 2,
        uploadedById: adminUserId,
      },
      {
        title: 'Courtyard Pool & Guest Room Balconies',
        imageUrl: '/images/hotel/pool-building-balconies.jpg',
        altText: 'Outdoor swimming pool and three-story balcony rooms at Ruwanara Royal Majestry',
        category: 'POOLS',
        displayOrder: 3,
        uploadedById: adminUserId,
      },
      {
        title: 'Year-Round Outdoor Swimming Pool',
        imageUrl: '/images/hotel/pool-view.jpg',
        altText: 'Daytime view of the outdoor swimming pool and sun deck',
        category: 'POOLS',
        displayOrder: 4,
        uploadedById: adminUserId,
      },
      {
        title: 'Poolside Evening Ambience',
        imageUrl: '/images/hotel/night-pool.jpg',
        altText: 'Illuminated swimming pool and terrace at dusk',
        category: 'POOLS',
        displayOrder: 5,
        uploadedById: adminUserId,
      },
      {
        title: 'Executive Suite Lounge & Bedroom',
        imageUrl: '/images/hotel/suite-lounge-room.jpg',
        altText: 'Spacious air-conditioned executive suite with lounge sofa, work desk, and mini fridge',
        category: 'ROOMS',
        displayOrder: 6,
        uploadedById: adminUserId,
      },
      {
        title: 'Deluxe Guest Room',
        imageUrl: '/images/hotel/guest-room.jpg',
        altText: 'Elegantly furnished hotel guest room',
        category: 'ROOMS',
        displayOrder: 7,
        uploadedById: adminUserId,
      },
      {
        title: 'Grand Ballroom — Warm Gold Wedding Setup',
        imageUrl: '/images/hotel/ballroom-warm-gold.jpg',
        altText: 'Crystal-chandelier grand ballroom arranged in warm gold and white wedding decor',
        category: 'BANQUET_HALLS',
        displayOrder: 8,
        uploadedById: adminUserId,
      },
      {
        title: 'King’s Court Bridal Dais & Ballroom',
        imageUrl: '/assets/halls/kings-court.jpg',
        altText: 'King’s Court bridal settee dais, LED ring chandeliers, and gold Chiavari seating',
        category: 'BANQUET_HALLS',
        displayOrder: 9,
        uploadedById: adminUserId,
      },
      {
        title: 'Queen’s Court Reception Hall',
        imageUrl: '/assets/halls/queens-court.jpg',
        altText: 'Queen’s Court reception hall setup with gold linens and floral hoops',
        category: 'BANQUET_HALLS',
        displayOrder: 10,
        uploadedById: adminUserId,
      },
      {
        title: 'Grand Ballroom — Crimson Gala Lighting',
        imageUrl: '/images/hotel/ballroom-red-lighting.jpg',
        altText: 'Banquet ballroom illuminated with crimson cove lighting and crystal chandeliers',
        category: 'BANQUET_HALLS',
        displayOrder: 11,
        uploadedById: adminUserId,
      },
      {
        title: 'Grand Ballroom — Royal Blue Evening Setup',
        imageUrl: '/images/hotel/ballroom-blue-lighting.jpg',
        altText: 'Banquet ballroom with royal blue LED ceiling lighting and wedding dais',
        category: 'BANQUET_HALLS',
        displayOrder: 12,
        uploadedById: adminUserId,
      },
      {
        title: 'Traditional Kandyan Wes Dancers Welcome',
        imageUrl: '/images/hotel/kandyan-wes-dancers.jpg',
        altText: 'Kandyan Wes dancers performing a traditional wedding welcome inside the ballroom',
        category: 'EVENTS',
        displayOrder: 13,
        uploadedById: adminUserId,
      },
      {
        title: 'Wedding Ceremony Stage & Floral Decor',
        imageUrl: '/assets/halls/ceremony-decor.jpg',
        altText: 'Traditional floral wedding ceremony stage setup inside the ballroom',
        category: 'EVENTS',
        displayOrder: 14,
        uploadedById: adminUserId,
      },
      {
        title: 'Black & Gold Banquet Table Decor',
        imageUrl: '/images/hotel/banquet-table-decor.jpg',
        altText: 'Formal round banquet table with gold ring floral centerpiece and red napkins',
        category: 'RESTAURANT',
        displayOrder: 15,
        uploadedById: adminUserId,
      },
      {
        title: 'Fine Banquet Dining Setting',
        imageUrl: '/assets/halls/banquet-dining.jpg',
        altText: 'Formal glassware, floral centerpieces, and ambient dining lighting',
        category: 'RESTAURANT',
        displayOrder: 16,
        uploadedById: adminUserId,
      },
      {
        title: 'Sri Lankan & Asian Buffet Spread',
        imageUrl: '/assets/halls/buffet-setup.jpg',
        altText: 'Signature hotel buffet display',
        category: 'RESTAURANT',
        displayOrder: 17,
        uploadedById: adminUserId,
      },
      {
        title: 'Garden Courtyard & Sun Terrace',
        imageUrl: '/images/hotel/pool-courtyard.jpg',
        altText: 'Lush tropical courtyard garden beside the swimming pool',
        category: 'FACILITIES',
        displayOrder: 18,
        uploadedById: adminUserId,
      },
    ],
  });
}

async function seedFacilitiesAndHours() {
  const facilities = [
    {
      name: 'Outdoor Swimming Pool & Kids’ Pool',
      category: 'POOL',
      description:
        'Year-round outdoor swimming pool with a dedicated kids’ pool, poolside sun terrace, loungers, and direct service from our pool bar.',
      openingHours: '07:00 AM - 08:00 PM',
      location: 'Central Courtyard Deck',
      imageUrl: '/images/hotel/pool-building-balconies.jpg',
      displayOrder: 1,
      gallery: [
        { imageUrl: '/images/hotel/pool-building-balconies.jpg', altText: 'Outdoor pool and three-story guest balconies', isPrimary: true, displayOrder: 1 },
        { imageUrl: '/images/hotel/pool-view.jpg', altText: 'Outdoor pool daylight view', isPrimary: false, displayOrder: 2 },
        { imageUrl: '/images/hotel/night-pool.jpg', altText: 'Outdoor pool illuminated at night', isPrimary: false, displayOrder: 3 },
        { imageUrl: '/images/hotel/pool-courtyard.jpg', altText: 'Courtyard sun terrace', isPrimary: false, displayOrder: 4 },
      ],
      openTime: '07:00',
      closeTime: '20:00',
    },
    {
      name: 'Garden Terrace, Shared Lounge & Outdoor Fireplace',
      category: 'RECREATION',
      description:
        'Relax in our landscaped tropical garden, breezy sun terrace, comfortable shared lounge, and cozy evening outdoor fireplace area.',
      openingHours: '06:00 AM - 11:00 PM',
      location: 'Garden & Courtyard Wing',
      imageUrl: '/images/hotel/pool-courtyard.jpg',
      displayOrder: 2,
      gallery: [
        { imageUrl: '/images/hotel/pool-courtyard.jpg', altText: 'Tropical garden courtyard and terrace', isPrimary: true, displayOrder: 1 },
        { imageUrl: '/images/hotel/night-pool.jpg', altText: 'Evening outdoor ambience', isPrimary: false, displayOrder: 2 },
      ],
      openTime: '06:00',
      closeTime: '23:00',
    },
    {
      name: '24-Hour Front Desk, Currency Exchange & Airport Shuttle',
      category: 'OTHER',
      description:
        'Round-the-clock reception, daily housekeeping, 24-hour room service, on-site currency exchange, and paid transfers to Bandaranaike International Airport (~50 km).',
      openingHours: 'Open 24 Hours',
      location: 'Main Lobby',
      imageUrl: '/images/hotel/exterior-facade-signage.jpg',
      displayOrder: 3,
      gallery: [
        { imageUrl: '/images/hotel/exterior-facade-signage.jpg', altText: 'Main hotel entrance and lobby wing', isPrimary: true, displayOrder: 1 },
      ],
      openTime: '00:00',
      closeTime: '23:59',
    },
    {
      name: 'Free Private Parking & Bicycle Parking',
      category: 'PARKING',
      description:
        'Complimentary, secure on-site private vehicle parking and bicycle parking available 24/7 for resident guests and banquet visitors.',
      openingHours: 'Open 24 Hours',
      location: 'Negombo Road Main Entrance',
      imageUrl: '/images/hotel/exterior-facade-signage.jpg',
      displayOrder: 4,
      gallery: [
        { imageUrl: '/images/hotel/exterior-facade-signage.jpg', altText: 'Private hotel parking entrance', isPrimary: true, displayOrder: 1 },
      ],
      openTime: '00:00',
      closeTime: '23:59',
    },
  ];

  // Clean up old placeholder facility names if unused
  await prisma.facility.updateMany({
    where: {
      name: {
        in: ['Infinity Swimming Pool', 'Royal Ayurveda & Wellness Spa', 'Executive Fitness Studio', 'Complimentary Valet & Banquet Parking'],
      },
    },
    data: { isActive: false },
  });

  for (const f of facilities) {
    const { gallery, openTime, closeTime, ...fields } = f;
    const saved = await prisma.facility.upsert({
      where: { name: fields.name },
      update: { ...fields, isActive: true },
      create: { ...fields, isActive: true },
    });

    await prisma.facilityImages.deleteMany({ where: { facilityId: saved.id } });
    if (gallery.length > 0) {
      await prisma.facilityImages.createMany({
        data: gallery.map((g) => ({ ...g, facilityId: saved.id })),
      });
    }

    for (let dayOfWeek = 0; dayOfWeek <= 6; dayOfWeek += 1) {
      await prisma.facilityHours.upsert({
        where: { facilityId_dayOfWeek: { facilityId: saved.id, dayOfWeek } },
        update: { openTime, closeTime, isClosed: false },
        create: { facilityId: saved.id, dayOfWeek, openTime, closeTime, isClosed: false },
      });
    }
  }
}

async function seedDining() {
  const pavilion = await prisma.restaurant.upsert({
    where: { name: 'The Royal Pavilion Restaurant' },
    update: {
      description:
        'Family-friendly on-site restaurant serving authentic Sri Lankan, Indian, Asian, and fresh seafood cuisines, with continental, à la carte & Asian breakfasts and special diet menus on request.',
      imageUrl: '/images/hotel/banquet-table-decor.jpg',
      openingHours: '06:30 AM - 10:30 PM',
      location: 'Ground Floor & Outdoor Terrace',
      isActive: true,
    },
    create: {
      name: 'The Royal Pavilion Restaurant',
      type: 'RESTAURANT',
      description:
        'Family-friendly on-site restaurant serving authentic Sri Lankan, Indian, Asian, and fresh seafood cuisines, with continental, à la carte & Asian breakfasts and special diet menus on request.',
      openingHours: '06:30 AM - 10:30 PM',
      location: 'Ground Floor & Outdoor Terrace',
      imageUrl: '/assets/halls/banquet-dining.jpg',
    },
  });

  const bar = await prisma.restaurant.upsert({
    where: { name: 'The Emerald Poolside Bar & Lounge' },
    update: {
      description:
        'Relaxed open-air pool bar serving chilled beverages, Ceylon-spiced cocktails, fresh fruit mocktails, and light bites beside the courtyard pool.',
      imageUrl: '/images/hotel/night-pool.jpg',
      openingHours: '11:00 AM - 11:30 PM',
      location: 'Central Pool Deck',
      isActive: true,
    },
    create: {
      name: 'The Emerald Poolside Bar & Lounge',
      type: 'BAR',
      description:
        'Relaxed open-air pool bar serving chilled beverages, Ceylon-spiced cocktails, fresh fruit mocktails, and light bites beside the courtyard pool.',
      openingHours: '11:00 AM - 11:30 PM',
      location: 'Central Pool Deck',
      imageUrl: '/images/hotel/night-pool.jpg',
    },
  });

  const addMenu = async (restaurantId, categoryName, sortOrder, items) => {
    let cat = await prisma.menuCategory.findFirst({ where: { restaurantId, name: categoryName } });
    if (!cat) {
      cat = await prisma.menuCategory.create({
        data: { restaurantId, name: categoryName, sortOrder },
      });
    }
    for (const item of items) {
      const exists = await prisma.menuItem.findFirst({ where: { categoryId: cat.id, name: item.name } });
      if (!exists) {
        await prisma.menuItem.create({ data: { categoryId: cat.id, ...item } });
      }
    }
  };

  await addMenu(pavilion.id, 'Breakfast Selections', 0, [
    {
      name: 'Traditional Sri Lankan & Asian Breakfast',
      description: 'String hoppers or hoppers served with kiri hodi, pol sambol, dhal curry, seasonal tropical fruit, and Ceylon tea.',
      price: '2100.00',
      dietaryTags: ['Local Specialty', 'Breakfast'],
    },
    {
      name: 'Continental Morning Platter',
      description: 'Freshly baked pastries, farm eggs to order, grilled sausages, toast, preserves, chilled juice, and brewed coffee.',
      price: '2300.00',
      dietaryTags: ['Continental', 'Breakfast'],
    },
  ]);

  await addMenu(pavilion.id, 'Main Courses', 1, [
    {
      name: 'Royal Sri Lankan Rice & Curry',
      description: 'Fragrant samba rice served with seven slow-simmered traditional curries, papadam, and pol sambol.',
      price: '3200.00',
      dietaryTags: ['Local Specialty'],
    },
    {
      name: 'Negombo Lagoon Black Pepper Prawns',
      description: 'Jumbo lagoon prawns wok-tossed with crushed Ceylon black pepper, curry leaves, and garlic butter.',
      price: '4800.00',
      dietaryTags: ['Seafood', 'Chef Special'],
    },
    {
      name: 'North Indian Butter Chicken & Garlic Naan',
      description: 'Tender tandoor-roasted chicken simmered in creamy spiced tomato gravy, served with warm buttered garlic naan.',
      price: '3600.00',
      dietaryTags: ['Indian Cuisine'],
    },
  ]);

  await addMenu(pavilion.id, 'Desserts', 2, [
    {
      name: 'Traditional Watalappan with Cashew Brittle',
      description: 'Rich kithul jaggery and coconut custard spiced with cardamom and topped with roasted cashews.',
      price: '1450.00',
      dietaryTags: ['Vegetarian', 'Local Specialty'],
    },
    {
      name: 'Warm Belgian Chocolate Fondant',
      description: 'Molten dark chocolate cake paired with Madagascar vanilla bean ice cream.',
      price: '1850.00',
      dietaryTags: ['Vegetarian'],
    },
  ]);

  await addMenu(bar.id, 'Signature Mocktails & Cocktails', 1, [
    {
      name: 'Ceylon Sunset Cooler',
      description: 'Fresh king coconut water infused with passion fruit, lime, and garden mint.',
      price: '1250.00',
      dietaryTags: ['Non-Alcoholic', 'Refreshing'],
    },
    {
      name: 'Emerald Arrack Sour',
      description: 'Aged Ceylon coconut arrack shaken with fresh lime, kithul treacle, and aromatic bitters.',
      price: '2400.00',
      dietaryTags: ['Signature Cocktail'],
    },
  ]);
}

async function seedSocialsAndFaqs() {
  const socials = [
    { platform: 'Facebook', url: 'https://facebook.com/ruwanararoyalmajestry' },
    { platform: 'Instagram', url: 'https://instagram.com/ruwanararoyalmajestry' },
    { platform: 'Booking.com', url: 'https://www.booking.com/hotel/lk/ruwanara-royal-majestry.en-gb.html' },
    { platform: 'TripAdvisor', url: 'https://tripadvisor.com' },
  ];
  for (const s of socials) {
    await prisma.socialLinks.upsert({
      where: { platform: s.platform },
      update: { url: s.url, isActive: true },
      create: { ...s, isActive: true },
    });
  }

  await prisma.faqs.deleteMany({});
  await prisma.faqs.createMany({
    data: [
      {
        question: 'Where is Ruwanara Royal Majestry located and how far is Colombo Airport?',
        answer:
          'We are located along Negombo Road, Dampelessa, Ambagahagedara, Narammala (Kurunegala District), approximately 50 km from Bandaranaike International Airport (CMB). Paid airport shuttle transfers can be arranged via our 24-hour front desk.',
        displayOrder: 1,
      },
      {
        question: 'What are the check-in and check-out times?',
        answer:
          'Check-in is available from 12:00 PM to 2:00 PM and check-out is until 11:00 AM (10:00 AM – 12:00 PM flexible subject to availability).',
        displayOrder: 2,
      },
      {
        question: 'How does online room booking confirmation work?',
        answer:
          'Every room booking request starts as PENDING until our front desk verifies live availability and confirms it. You receive instant in-app and email updates for confirmations, changes, and payments.',
        displayOrder: 3,
      },
      {
        question: 'Does the hotel have a swimming pool and kids’ pool?',
        answer:
          'Yes! We feature a year-round outdoor swimming pool with a dedicated kids’ pool, sun terrace, garden courtyard, and adjacent pool bar open daily from 7:00 AM to 8:00 PM.',
        displayOrder: 4,
      },
      {
        question: 'What dining and breakfast options are available on-site?',
        answer:
          'Our family-friendly restaurant serves local Sri Lankan, Indian, Asian, and seafood cuisines, along with continental, à la carte, and Asian breakfasts. Special diet menus and 24-hour room service are available on request.',
        displayOrder: 5,
      },
      {
        question: 'How do I reserve a wedding or conference hall?',
        answer:
          'Explore King’s Court and Queen’s Court on our Halls page, check live date/time availability, choose a Silver, Gold, or Platinum package plus optional ceremony services, and submit your request for a formal quotation.',
        displayOrder: 6,
      },
    ],
  });
}

async function seedFeaturedTestimonials() {
  const existingFeatured = await prisma.feedback.count({
    where: { isPublished: true, isFeatured: true },
  });
  if (existingFeatured > 0) return;

  const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
  if (!customerRole) return;

  const demoGuests = [
    {
      email: 'nimali.perera@example.com',
      firstName: 'Nimali',
      lastName: 'Perera',
      phone: '+94 77 123 4567',
      country: 'Sri Lanka',
      rating: 5,
      comment:
        'Clean, spacious rooms with peaceful courtyard pool views and wonderfully helpful staff. Our family loved the outdoor pool and fresh Sri Lankan breakfast.',
    },
    {
      email: 'david.clarke@example.com',
      firstName: 'David',
      lastName: 'Clarke',
      phone: '+44 7700 900123',
      country: 'United Kingdom',
      rating: 5,
      comment:
        'A quiet, relaxing sanctuary along Negombo Road in Narammala — convenient after landing at Colombo Airport. Spotless room, great seafood curry, and warm hospitality.',
    },
    {
      email: 'kasun.bandara@example.com',
      firstName: 'Kasun',
      lastName: 'Bandara',
      phone: '+94 71 987 6543',
      country: 'Sri Lanka',
      rating: 5,
      comment:
        'Hosted our family celebration at Queen’s Court — ample free parking for all our guests, beautiful decor, and attentive 24-hour team support throughout.',
    },
  ];

  const demoPasswordHash = await bcrypt.hash('Guest@12345', 10);

  for (const g of demoGuests) {
    const user = await prisma.user.upsert({
      where: { email: g.email },
      update: {},
      create: {
        email: g.email,
        passwordHash: demoPasswordHash,
        roleId: customerRole.id,
        isActive: true,
        customer: {
          create: {
            firstName: g.firstName,
            lastName: g.lastName,
            phone: g.phone,
            country: g.country,
            marketingOptIn: true,
          },
        },
      },
      include: { customer: true },
    });

    if (user.customer) {
      await prisma.feedback.create({
        data: {
          customerId: user.customer.id,
          rating: g.rating,
          comment: g.comment,
          isPublished: true,
          isFeatured: true,
        },
      });
    }
  }
}

async function main() {
  console.log('Seeding authentic Ruwanara Royal Majestry public website content...');
  const adminUser = await prisma.user.findFirst({
    where: { role: { name: 'ADMIN' } },
    select: { id: true },
  });

  await seedHotelAndAbout(adminUser?.id || null);
  await seedHeroSlides();
  await seedHighlights();
  await seedGallery(adminUser?.id || null);
  await seedFacilitiesAndHours();
  await seedDining();
  await seedSocialsAndFaqs();
  await seedFeaturedTestimonials();

  console.log('Authentic public website content seed complete!');
}

main()
  .catch((err) => {
    console.error('Error seeding public content:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
