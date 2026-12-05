/**
 * Member 5 - Ruwanara Royal Majesty's real banquet halls, packages and add-on services.
 * Safe to run many times: halls and services upsert by name, packages are matched by hall + name.
 * Run from /backend:  node prisma/seed-halls.js
 *
 * Source: client interview (two halls, King's Court and Queen's Court, about 600 guests combined;
 * wedding packages include food, decoration, Poruwa, Ashtaka & Jayamangala Gatha, Wes dancers,
 * DJ and cocktail bites). The per-hall capacity split and the LKR prices are sample values
 * until the hotel confirms them.
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const HALLS = [
  {
    hall: {
      name: "King's Court",
      type: 'WEDDING',
      capacity: 350,
      basePrice: '220000.00',
      description:
        'The larger of our two banquet halls: a carpeted ballroom with crystal chandeliers and a lit ceiling, ideal for weddings with a Kandyan welcome.',
      amenities: ['Crystal Chandeliers', 'Stage & Lighting', 'Sound System', 'Bridal Changing Room', 'Central A/C'],
      // Assumed (confirm with the hotel): King's Court is the carpeted crystal-chandelier ballroom in ceremony-decor.jpg.
      imageUrl: '/assets/halls/ceremony-decor.jpg',
    },
    packages: [
      {
        name: 'Royal Wedding Package',
        description:
          'All-inclusive wedding: buffet, theme decoration, Poruwa ceremony with Ashtaka and Jayamangala Gatha, Wes dancers, DJ and cocktail bites.',
        price: '650000.00',
        inclusions: [
          'Wedding Buffet',
          'Theme Decoration',
          'Poruwa Ceremony',
          'Ashtaka & Jayamangala Gatha',
          'Wes Dancers Welcome',
          'DJ Music',
          'Cocktail Bites',
        ],
      },
      {
        name: 'Homecoming Package',
        description: 'Evening homecoming reception with buffet dinner, floral decoration, DJ and cocktail bites.',
        price: '480000.00',
        inclusions: ['Buffet Dinner', 'Floral Decoration', 'DJ Music', 'Cocktail Bites'],
      },
    ],
  },
  {
    hall: {
      name: "Queen's Court",
      type: 'MULTI_PURPOSE',
      capacity: 250,
      basePrice: '160000.00',
      description:
        'Flexible hall with a bridal settee dais, LED ring chandeliers and gold Chiavari seating, for smaller weddings, receptions, conferences and corporate events.',
      amenities: ['Bridal Dais', 'LED Ring Chandeliers', 'Flexible Layouts', 'Projector & Screen', 'Central A/C'],
      imageUrl: '/assets/halls/queens-court.jpg',
    },
    packages: [
      {
        name: 'Classic Wedding Package',
        description: 'Wedding buffet, floral decoration, Poruwa ceremony and DJ for up to 250 guests.',
        price: '450000.00',
        inclusions: ['Wedding Buffet', 'Floral Decoration', 'Poruwa Ceremony', 'DJ Music'],
      },
      {
        name: 'Corporate Day Package',
        description: 'Full-day hall hire with projector, two tea breaks and a lunch buffet.',
        price: '280000.00',
        inclusions: ['Projector & Mic', '2 Tea Breaks', 'Lunch Buffet', 'Free Wi-Fi'],
      },
    ],
  },
];

const SERVICES = [
  {
    name: 'Poruwa Ceremony Setup',
    description: 'Decorated Poruwa with traditional ceremony items and an officiant.',
    price: '35000.00',
  },
  {
    name: 'Ashtaka & Jayamangala Gatha',
    description: 'Ashtaka recital and Jayamangala Gatha singers for the Poruwa ceremony.',
    price: '25000.00',
  },
  {
    name: 'Wes Dancers Welcome',
    description: 'Traditional Kandyan Wes dancers and drummers to welcome the couple.',
    price: '40000.00',
  },
  {
    name: 'Theme Decoration Upgrade',
    description: 'Premium floral and themed decoration for the dais, entrance and tables.',
    price: '60000.00',
  },
  {
    name: 'Cocktail Bites Platter',
    description: 'Assorted cocktail bites served during the reception (per 100 guests).',
    price: '30000.00',
  },
];

async function main() {
  for (const { hall, packages } of HALLS) {
    const saved = await prisma.hall.upsert({
      where: { name: hall.name },
      update: { ...hall, isActive: true },
      create: hall,
    });
    for (const pkg of packages) {
      const existing = await prisma.hallPackage.findFirst({ where: { hallId: saved.id, name: pkg.name } });
      if (existing) {
        await prisma.hallPackage.update({ where: { id: existing.id }, data: { ...pkg, isActive: true } });
      } else {
        await prisma.hallPackage.create({ data: { ...pkg, hallId: saved.id } });
      }
    }
    console.log('upserted hall', saved.name, `(${packages.length} packages)`);
  }

  for (const service of SERVICES) {
    await prisma.hallService.upsert({
      where: { name: service.name },
      update: { ...service, isActive: true },
      create: service,
    });
    console.log('upserted service', service.name);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
