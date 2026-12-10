/**
 * Home page hero slideshow. The owner's sharpest landscape photos (1600x1200),
 * so they stay crisp when stretched full-width.
 * Used by seed-public.js and update-hero-slides.js.
 */
const HERO_SLIDES = [
  {
    title: 'Welcome to Ruwanara Royal Majestry',
    subtitle:
      'Peaceful luxury stays, poolside dining & grand celebrations along Negombo Road, Dampelessa, Narammala — only 50 km from Colombo Airport.',
    imageUrl: '/images/hotel/exterior-day-glass-facade.jpg',
    buttonText: 'Explore Rooms & Suites',
    buttonLink: '/rooms',
    displayOrder: 1,
    isActive: true,
  },
  {
    title: 'Grand Weddings & Royal Banquets',
    subtitle:
      'Celebrate beneath crystal chandeliers in our pillared ballroom, with Kandyan Wes dancers and Silver, Gold & Platinum per-plate packages.',
    imageUrl: '/images/hotel/ballroom-gold-chandeliers.jpg',
    buttonText: 'Reserve a Banquet Hall',
    buttonLink: '/halls',
    displayOrder: 2,
    isActive: true,
  },
  {
    title: 'Warm, Spacious Deluxe Rooms',
    subtitle:
      'Air-conditioned rooms with crisp linens, handcrafted wooden furniture, work desks and soft ambient lighting for a restful stay.',
    imageUrl: '/images/hotel/deluxe-room-bed.jpg',
    buttonText: 'Check Room Availability',
    buttonLink: '/rooms',
    displayOrder: 3,
    isActive: true,
  },
  {
    title: 'Unforgettable Evening Celebrations',
    subtitle:
      'As night falls, our illuminated entrance welcomes wedding parties, homecomings and family gatherings in royal style.',
    imageUrl: '/images/hotel/exterior-night-illuminated.jpg',
    buttonText: 'Plan Your Event',
    buttonLink: '/halls',
    displayOrder: 4,
    isActive: true,
  },
  {
    title: 'Executive Suites with Private Lounges',
    subtitle:
      'Generous suites with a sofa lounge, mini fridge, flat-screen TV and plenty of room to unwind after a day of celebrations.',
    imageUrl: '/images/hotel/suite-lounge-living-area.jpg',
    buttonText: 'View Rooms & Suites',
    buttonLink: '/rooms',
    displayOrder: 5,
    isActive: true,
  },
  {
    title: 'Courtyard Pool & Garden Terrace',
    subtitle:
      'Unwind by our year-round outdoor pool, framed by palms, sun loungers and our balcony rooms.',
    imageUrl: '/images/hotel/pool-view.jpg',
    buttonText: 'Discover Facilities',
    buttonLink: '/facilities',
    displayOrder: 6,
    isActive: true,
  },
];

module.exports = { HERO_SLIDES };
