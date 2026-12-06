/**
 * Idempotent Public Website & Rich Catalog Seeder — Ruwanara Royal Majesty
 * Populates Member 1 public CMS tables (HotelInfo, AboutContent, HeroSlides,
 * HomeHighlights, GalleryImages, FacilityImages, FacilityHours, SocialLinks, Faqs),
 * enriches Dining/Facilities, and adds 3 published featured guest reviews.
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
      name: 'Ruwanara Royal Majesty',
      tagline: 'Timeless Sri Lankan Hospitality, Luxury Stays & Grand Celebrations',
      address: 'No. 48, Royal Heritage Avenue, Kurunegala Road',
      city: 'Kurunegala',
      country: 'Sri Lanka',
      phone1: '+94 37 222 8900',
      phone2: '+94 77 890 4500',
      email: 'reservations@ruwanararoyalmajesty.com',
      mapEmbedUrl:
        'https://www.google.com/maps?q=Kurunegala+Sri+Lanka&output=embed',
      checkInTime: '14:00',
      checkOutTime: '11:00',
      updatedById: adminUserId,
    },
    create: {
      id: 1,
      name: 'Ruwanara Royal Majesty',
      tagline: 'Timeless Sri Lankan Hospitality, Luxury Stays & Grand Celebrations',
      address: 'No. 48, Royal Heritage Avenue, Kurunegala Road',
      city: 'Kurunegala',
      country: 'Sri Lanka',
      phone1: '+94 37 222 8900',
      phone2: '+94 77 890 4500',
      email: 'reservations@ruwanararoyalmajesty.com',
      mapEmbedUrl:
        'https://www.google.com/maps?q=Kurunegala+Sri+Lanka&output=embed',
      checkInTime: '14:00',
      checkOutTime: '11:00',
      updatedById: adminUserId,
    },
  });

  await prisma.aboutContent.upsert({
    where: { id: 1 },
    update: {
      title: 'Where Royal Heritage Meets Contemporary Comfort',
      overview:
        'Nestled amidst tranquil tropical gardens, Ruwanara Royal Majesty blends refined Sri Lankan hospitality with modern luxury. Whether you are planning a relaxing family getaway, an executive stay, or an unforgettable royal wedding, our dedicated team crafts every detail with warmth and precision.',
      history:
        'Founded with a vision to bring signature resort elegance and grand banquet excellence under one roof, Ruwanara Royal Majesty has grown into a premier destination for both local celebrations and international travelers seeking serene comfort.',
      vision:
        'To be Sri Lanka’s most admired boutique luxury hotel and celebration venue, celebrated for gracious service, culinary artistry, and unforgettable guest moments.',
      mission:
        'Deliver seamless online reservations, thoughtfully curated rooms, world-class banquet facilities, and personalized hospitality that makes every guest feel genuinely valued.',
      imageUrl: '/assets/halls/hotel-facade.jpg',
      updatedById: adminUserId,
    },
    create: {
      id: 1,
      title: 'Where Royal Heritage Meets Contemporary Comfort',
      overview:
        'Nestled amidst tranquil tropical gardens, Ruwanara Royal Majesty blends refined Sri Lankan hospitality with modern luxury. Whether you are planning a relaxing family getaway, an executive stay, or an unforgettable royal wedding, our dedicated team crafts every detail with warmth and precision.',
      history:
        'Founded with a vision to bring signature resort elegance and grand banquet excellence under one roof, Ruwanara Royal Majesty has grown into a premier destination for both local celebrations and international travelers seeking serene comfort.',
      vision:
        'To be Sri Lanka’s most admired boutique luxury hotel and celebration venue, celebrated for gracious service, culinary artistry, and unforgettable guest moments.',
      mission:
        'Deliver seamless online reservations, thoughtfully curated rooms, world-class banquet facilities, and personalized hospitality that makes every guest feel genuinely valued.',
      imageUrl: '/assets/halls/hotel-facade.jpg',
      updatedById: adminUserId,
    },
  });
}

async function seedHeroSlides() {
  const existingCount = await prisma.heroSlides.count();
  if (existingCount > 0) return;

  await prisma.heroSlides.createMany({
    data: [
      {
        title: 'Sanctuary of Royal Elegance',
        subtitle:
          'Unwind by our serene courtyard infinity pool and indulge in timeless Sri Lankan hospitality.',
        imageUrl: '/images/hotel/pool-view.jpg',
        buttonText: 'Explore Rooms & Suites',
        buttonLink: '/rooms',
        displayOrder: 1,
        isActive: true,
      },
      {
        title: 'Grand Weddings & Royal Banquets',
        subtitle:
          'Host unforgettable weddings and corporate galas at King’s Court and Queen’s Court with bespoke per-plate packages.',
        imageUrl: '/assets/halls/kings-court.jpg',
        buttonText: 'Reserve a Banquet Hall',
        buttonLink: '/halls',
        displayOrder: 2,
        isActive: true,
      },
      {
        title: 'Restful Suites Designed for Comfort',
        subtitle:
          'Thoughtfully appointed deluxe rooms and family suites with tranquil garden and poolside views.',
        imageUrl: '/images/hotel/guest-room.jpg',
        buttonText: 'Check Room Availability',
        buttonLink: '/rooms',
        displayOrder: 3,
        isActive: true,
      },
      {
        title: 'Magical Evenings Under the Stars',
        subtitle:
          'Savour signature Sri Lankan cuisine, handcrafted cocktails, and starlit poolside relaxation.',
        imageUrl: '/images/hotel/night-pool.jpg',
        buttonText: 'View Seasonal Offers',
        buttonLink: '/offers',
        displayOrder: 4,
        isActive: true,
      },
    ],
  });
}

async function seedHighlights() {
  const existingCount = await prisma.homeHighlights.count();
  if (existingCount > 0) return;

  await prisma.homeHighlights.createMany({
    data: [
      {
        title: 'Luxury Rooms & Family Suites',
        description:
          'Air-conditioned sanctuaries featuring plush bedding, private balconies, and attentive room service.',
        icon: 'bed',
        imageUrl: '/images/hotel/guest-room.jpg',
        linkUrl: '/rooms',
        displayOrder: 1,
        isActive: true,
      },
      {
        title: 'Iconic Wedding & Conference Halls',
        description:
          'Pillarless reception halls with Silver, Gold & Platinum packages and traditional Poruwa ceremony services.',
        icon: 'calendar',
        imageUrl: '/assets/halls/queens-court.jpg',
        linkUrl: '/halls',
        displayOrder: 2,
        isActive: true,
      },
      {
        title: 'Curated Dining & Lounge Bar',
        description:
          'Authentic Sri Lankan rice & curry, continental grills, buffet feasts, and artisanal evening cocktails.',
        icon: 'utensils',
        imageUrl: '/assets/halls/banquet-dining.jpg',
        linkUrl: '/dining',
        displayOrder: 3,
        isActive: true,
      },
      {
        title: 'Courtyard Infinity Pool',
        description:
          'Swim in our crystal-clear outdoor pool surrounded by lush greenery and ambient evening lighting.',
        icon: 'pool',
        imageUrl: '/images/hotel/pool-courtyard.jpg',
        linkUrl: '/facilities',
        displayOrder: 4,
        isActive: true,
      },
      {
        title: 'Seasonal Sri Lankan Offers',
        description:
          'Save on Christmas, Avurudu, weddings, batch reunions, and weekend stays with instant promo codes.',
        icon: 'star',
        imageUrl: '/assets/halls/buffet-setup.jpg',
        linkUrl: '/offers',
        displayOrder: 5,
        isActive: true,
      },
      {
        title: 'High-Speed Wi-Fi & Valet Parking',
        description:
          'Complimentary resort-wide Wi-Fi, secure spacious parking for wedding guests, and 24/7 concierge care.',
        icon: 'wifi',
        imageUrl: '/assets/halls/hotel-facade.jpg',
        linkUrl: '/contact',
        displayOrder: 6,
        isActive: true,
      },
    ],
  });
}

async function seedGallery(adminUserId) {
  const existingCount = await prisma.galleryImages.count();
  if (existingCount > 0) return;

  await prisma.galleryImages.createMany({
    data: [
      {
        title: 'Ruwanara Royal Majesty Facade',
        imageUrl: '/assets/halls/hotel-facade.jpg',
        altText: 'Ruwanara Royal Majesty hotel exterior view',
        category: 'HOTEL',
        displayOrder: 1,
        uploadedById: adminUserId,
      },
      {
        title: 'Courtyard Pool View',
        imageUrl: '/images/hotel/pool-view.jpg',
        altText: 'Daytime view of the outdoor swimming pool',
        category: 'POOLS',
        displayOrder: 2,
        uploadedById: adminUserId,
      },
      {
        title: 'Poolside Evening Ambience',
        imageUrl: '/images/hotel/night-pool.jpg',
        altText: 'Illuminated swimming pool at dusk',
        category: 'POOLS',
        displayOrder: 3,
        uploadedById: adminUserId,
      },
      {
        title: 'Tropical Pool Courtyard',
        imageUrl: '/images/hotel/pool-courtyard.jpg',
        altText: 'Lush courtyard beside the swimming pool',
        category: 'FACILITIES',
        displayOrder: 4,
        uploadedById: adminUserId,
      },
      {
        title: 'Signature Guest Suite',
        imageUrl: '/images/hotel/guest-room.jpg',
        altText: 'Elegantly furnished hotel guest room',
        category: 'ROOMS',
        displayOrder: 5,
        uploadedById: adminUserId,
      },
      {
        title: 'King’s Court Ballroom',
        imageUrl: '/assets/halls/kings-court.jpg',
        altText: 'King’s Court grand wedding hall',
        category: 'BANQUET_HALLS',
        displayOrder: 6,
        uploadedById: adminUserId,
      },
      {
        title: 'Queen’s Court Reception Hall',
        imageUrl: '/assets/halls/queens-court.jpg',
        altText: 'Queen’s Court reception hall setup',
        category: 'BANQUET_HALLS',
        displayOrder: 7,
        uploadedById: adminUserId,
      },
      {
        title: 'Traditional Ceremony Decor',
        imageUrl: '/assets/halls/ceremony-decor.jpg',
        altText: 'Floral wedding ceremony stage decor',
        category: 'EVENTS',
        displayOrder: 8,
        uploadedById: adminUserId,
      },
      {
        title: 'Fine Banquet Dining',
        imageUrl: '/assets/halls/banquet-dining.jpg',
        altText: 'Fine dining table setting at Ruwanara Royal Majesty',
        category: 'RESTAURANT',
        displayOrder: 9,
        uploadedById: adminUserId,
      },
      {
        title: 'Royal Buffet Spread',
        imageUrl: '/assets/halls/buffet-setup.jpg',
        altText: 'Signature hotel buffet display',
        category: 'RESTAURANT',
        displayOrder: 10,
        uploadedById: adminUserId,
      },
    ],
  });
}

async function seedFacilitiesAndHours() {
  const facilities = [
    {
      name: 'Infinity Swimming Pool',
      category: 'POOL',
      description:
        'Outdoor temperature-controlled infinity pool surrounded by tropical palms with sun loungers and poolside refreshment service.',
      openingHours: '07:00 AM - 08:00 PM',
      location: 'Courtyard Terrace',
      imageUrl: '/images/hotel/pool-view.jpg',
      displayOrder: 1,
      gallery: [
        { imageUrl: '/images/hotel/pool-view.jpg', altText: 'Infinity pool daylight view', isPrimary: true, displayOrder: 1 },
        { imageUrl: '/images/hotel/night-pool.jpg', altText: 'Infinity pool at night', isPrimary: false, displayOrder: 2 },
        { imageUrl: '/images/hotel/pool-courtyard.jpg', altText: 'Pool courtyard', isPrimary: false, displayOrder: 3 },
      ],
      openTime: '07:00',
      closeTime: '20:00',
    },
    {
      name: 'Royal Ayurveda & Wellness Spa',
      category: 'SPA',
      description:
        'Rejuvenating traditional Sri Lankan herbal therapies, aromatherapy massages, and steam relaxation rooms.',
      openingHours: '09:00 AM - 09:00 PM',
      location: 'Garden Wellness Wing',
      imageUrl: '/images/hotel/pool-courtyard.jpg',
      displayOrder: 2,
      gallery: [
        { imageUrl: '/images/hotel/pool-courtyard.jpg', altText: 'Tranquil spa garden wing', isPrimary: true, displayOrder: 1 },
      ],
      openTime: '09:00',
      closeTime: '21:00',
    },
    {
      name: 'Executive Fitness Studio',
      category: 'GYM',
      description:
        'Air-conditioned modern gym equipped with cardio treadmills, free weights, and stretching zones overlooking the gardens.',
      openingHours: '06:00 AM - 10:00 PM',
      location: 'Level 1, East Wing',
      imageUrl: '/images/hotel/guest-room.jpg',
      displayOrder: 3,
      gallery: [
        { imageUrl: '/images/hotel/guest-room.jpg', altText: 'Executive wellness studio', isPrimary: true, displayOrder: 1 },
      ],
      openTime: '06:00',
      closeTime: '22:00',
    },
    {
      name: 'Complimentary Valet & Banquet Parking',
      category: 'PARKING',
      description:
        'Spacious, 24-hour CCTV-monitored parking area accommodating resident guests and large wedding or conference gatherings.',
      openingHours: 'Open 24 Hours',
      location: 'Main Entrance & South Courtyard',
      imageUrl: '/assets/halls/hotel-facade.jpg',
      displayOrder: 4,
      gallery: [
        { imageUrl: '/assets/halls/hotel-facade.jpg', altText: 'Hotel entrance and valet zone', isPrimary: true, displayOrder: 1 },
      ],
      openTime: '00:00',
      closeTime: '23:59',
    },
  ];

  for (const f of facilities) {
    const { gallery, openTime, closeTime, ...fields } = f;
    const saved = await prisma.facility.upsert({
      where: { name: fields.name },
      update: fields,
      create: fields,
    });

    const imgCount = await prisma.facilityImages.count({ where: { facilityId: saved.id } });
    if (imgCount === 0 && gallery.length > 0) {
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
      imageUrl: '/assets/halls/banquet-dining.jpg',
      openingHours: '06:30 AM - 10:30 PM',
    },
    create: {
      name: 'The Royal Pavilion Restaurant',
      type: 'RESTAURANT',
      description: 'All-day fine dining featuring authentic Sri Lankan specialties and international cuisine.',
      openingHours: '06:30 AM - 10:30 PM',
      location: 'Ground Floor, Main Wing',
      imageUrl: '/assets/halls/banquet-dining.jpg',
    },
  });

  const bar = await prisma.restaurant.upsert({
    where: { name: 'The Emerald Poolside Bar & Lounge' },
    update: {
      imageUrl: '/images/hotel/night-pool.jpg',
      openingHours: '11:00 AM - 11:30 PM',
    },
    create: {
      name: 'The Emerald Poolside Bar & Lounge',
      type: 'BAR',
      description: 'Relaxed open-air lounge serving Ceylon-spiced cocktails, mocktails, artisan teas, and tapas.',
      openingHours: '11:00 AM - 11:30 PM',
      location: 'Courtyard Pool Terrace',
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

  await addMenu(pavilion.id, 'Main Courses', 1, [
    {
      name: 'Royal Sri Lankan Rice & Curry',
      description: 'Fragrant samba rice served with seven slow-simmered traditional curries, papadam, and sambol.',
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
      name: 'Herb-Crusted Grilled Chicken Supreme',
      description: 'Char-grilled chicken breast with rosemary jus, creamy mashed potatoes, and seasonal vegetables.',
      price: '3900.00',
      dietaryTags: ['Continental'],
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
    { platform: 'Facebook', url: 'https://facebook.com/ruwanararoyalmajesty' },
    { platform: 'Instagram', url: 'https://instagram.com/ruwanararoyalmajesty' },
    { platform: 'YouTube', url: 'https://youtube.com/@ruwanararoyalmajesty' },
    { platform: 'TripAdvisor', url: 'https://tripadvisor.com' },
  ];
  for (const s of socials) {
    await prisma.socialLinks.upsert({
      where: { platform: s.platform },
      update: { url: s.url, isActive: true },
      create: { ...s, isActive: true },
    });
  }

  const faqCount = await prisma.faqs.count();
  if (faqCount === 0) {
    await prisma.faqs.createMany({
      data: [
        {
          question: 'How does room booking confirmation work?',
          answer:
            'When you submit a room booking request online, it starts as PENDING. Our hotel reservations team verifies live room availability and confirms your booking, sending you an instant in-app and email notification.',
          displayOrder: 1,
        },
        {
          question: 'What are the standard check-in and check-out times?',
          answer:
            'Standard check-in starts at 2:00 PM (14:00) and check-out is by 11:00 AM (11:00). Early check-in or late check-out can be requested via special requests subject to availability.',
          displayOrder: 2,
        },
        {
          question: 'How do I reserve a wedding or conference hall?',
          answer:
            'Visit our Halls page to compare King’s Court and Queen’s Court, check live date/time availability, pick a Silver, Gold, or Platinum package plus optional ceremony services, and submit your reservation request for a formal quotation.',
          displayOrder: 3,
        },
        {
          question: 'Can I apply seasonal promo codes to my stay or event?',
          answer:
            'Yes! Check our Offers page for active seasonal promo codes (such as Avurudu, Christmas, Wedding, and Weekend deals) and copy the code to apply during booking.',
          displayOrder: 4,
        },
        {
          question: 'Can I modify or cancel a pending booking request?',
          answer:
            'Yes. Registered customers can view their booking history, request changes, or cancel pending requests directly from the Customer Portal.',
          displayOrder: 5,
        },
        {
          question: 'Is parking available for wedding and banquet guests?',
          answer:
            'Yes, Ruwanara Royal Majesty provides complimentary, 24/7 monitored parking for both resident hotel guests and large banquet or conference attendees.',
          displayOrder: 6,
        },
      ],
    });
  }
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
        'We celebrated our daughter’s homecoming at Queen’s Court — the floral decor, per-plate buffet, and staff coordination were flawless from start to finish.',
    },
    {
      email: 'david.clarke@example.com',
      firstName: 'David',
      lastName: 'Clarke',
      phone: '+44 7700 900123',
      country: 'United Kingdom',
      rating: 5,
      comment:
        'The Majesty Executive Suite and evening swim in the courtyard pool were unforgettable. Truly warm Sri Lankan hospitality and spotless rooms.',
    },
    {
      email: 'kasun.bandara@example.com',
      firstName: 'Kasun',
      lastName: 'Bandara',
      phone: '+94 71 987 6543',
      country: 'Sri Lanka',
      rating: 5,
      comment:
        'Booking our family weekend stay online was effortless, and the Royal Sri Lankan Rice & Curry at The Royal Pavilion was the highlight of our trip!',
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
  console.log('Seeding Ruwanara Royal Majesty public website content...');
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

  console.log('Public website content seed complete!');
}

main()
  .catch((err) => {
    console.error('Error seeding public content:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
