/**
 * One-off content refresh: puts the owner's best photos on the home page.
 *   - replaces the home hero slideshow (HeroSlides table only)
 *   - adds the owner's new photos to the public Gallery (skips any already there)
 * Does not touch any other table. Run from backend/:  npm run content:hero
 */
const prisma = require('../src/config/db');
const { HERO_SLIDES } = require('./hero-slides');

const NEW_GALLERY_PHOTOS = [
  { title: 'Ruwanara Royal Majestry — Daytime Facade', imageUrl: '/images/hotel/exterior-day-glass-facade.jpg', altText: 'Glass-fronted hotel facade with tropical gardens under a blue sky', category: 'HOTEL' },
  { title: 'Illuminated Entrance at Night', imageUrl: '/images/hotel/exterior-night-illuminated.jpg', altText: 'Hotel entrance lit in red and gold with festive fairy lights', category: 'HOTEL' },
  { title: 'Traditional Drummer Welcome', imageUrl: '/images/hotel/exterior-white-facade-drummer.jpg', altText: 'Kandyan drummer welcoming guests at the white colonnaded entrance', category: 'EVENTS' },
  { title: 'Evening Wedding Arrival', imageUrl: '/images/hotel/exterior-night-wedding-guests.jpg', altText: 'Wedding guests arriving at the illuminated hotel entrance', category: 'EVENTS' },
  { title: 'Ballroom — Gold Chandeliers', imageUrl: '/images/hotel/ballroom-gold-chandeliers.jpg', altText: 'Grand ballroom with crystal chandeliers, gold chairs and white table linen', category: 'BANQUET_HALLS' },
  { title: 'Ballroom — Crimson Dinner Setup', imageUrl: '/images/hotel/ballroom-red-chandeliers-dinner.jpg', altText: 'Ballroom dinner setup under crimson cove lighting and chandeliers', category: 'BANQUET_HALLS' },
  { title: 'Ballroom — Royal Blue Evening', imageUrl: '/images/hotel/ballroom-blue-chandeliers-dinner.jpg', altText: 'Ballroom with blue ceiling lighting and gold Chiavari chairs', category: 'BANQUET_HALLS' },
  { title: 'Kandyan Dancers in the Ballroom', imageUrl: '/images/hotel/kandyan-dancers-ballroom.jpg', altText: 'Kandyan dancers performing a traditional welcome in the ballroom', category: 'EVENTS' },
  { title: 'Black & Gold Banquet Table', imageUrl: '/images/hotel/banquet-table-setting.jpg', altText: 'Round banquet table with gold ring centerpiece and red napkins', category: 'BANQUET_HALLS' },
  { title: 'Deluxe Room', imageUrl: '/images/hotel/deluxe-room-bed.jpg', altText: 'Deluxe room with floral feature wall and double bed', category: 'ROOMS' },
  { title: 'Executive Suite Lounge', imageUrl: '/images/hotel/suite-lounge-living-area.jpg', altText: 'Suite living area with sofa, coffee table and work desk', category: 'ROOMS' },
  { title: 'Family Room — Twin Double Beds', imageUrl: '/images/hotel/family-room-twin-beds.jpg', altText: 'Family room with two double beds and warm lighting', category: 'ROOMS' },
  { title: 'Suite Bedroom View', imageUrl: '/images/hotel/suite-bed-lounge-view.jpg', altText: 'View from the bed across the suite lounge', category: 'ROOMS' },
  { title: 'Pool Deck & Balcony Rooms', imageUrl: '/images/hotel/pool-deck-balconies.jpg', altText: 'Outdoor pool with wooden deck and balcony guest rooms', category: 'POOLS' },
];

async function main() {
  await prisma.$transaction([
    prisma.heroSlides.deleteMany({}),
    prisma.heroSlides.createMany({ data: HERO_SLIDES }),
  ]);
  console.log(`Hero slideshow updated (${HERO_SLIDES.length} slides).`);

  const existing = await prisma.galleryImages.findMany({ select: { imageUrl: true, displayOrder: true } });
  const known = new Set(existing.map((row) => row.imageUrl));
  let order = existing.reduce((max, row) => Math.max(max, row.displayOrder), 0);
  const toAdd = NEW_GALLERY_PHOTOS.filter((photo) => !known.has(photo.imageUrl)).map((photo) => ({
    ...photo,
    displayOrder: ++order,
  }));
  if (toAdd.length > 0) {
    await prisma.galleryImages.createMany({ data: toAdd });
  }
  console.log(`Gallery: added ${toAdd.length} new photo(s), ${NEW_GALLERY_PHOTOS.length - toAdd.length} already present.`);
}

main()
  .catch((err) => {
    console.error('Content refresh failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
