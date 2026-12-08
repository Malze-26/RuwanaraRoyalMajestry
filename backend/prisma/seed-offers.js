/**
 * Member 8 - sample Sri Lankan seasonal offers (safe to run many times: upserts by promoCode).
 * Run from /backend:  node prisma/seed-offers.js
 * Photos reuse the existing hotel images in frontend/public/assets/halls/.
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const d = (s) => new Date(`${s}T00:00:00.000Z`);

const OFFERS = [
  {
    promoCode: 'XMAS25',
    title: 'Christmas Celebration Getaway',
    description: 'Celebrate Christmas with family at Ruwanara Royal Majestry. Festive buffet dinner, carols, Santa for the kids and 25% off all room stays from 20 to 27 December.',
    bannerImageUrl: '/images/hotel/exterior-facade-signage.jpg',
    discountType: 'PERCENTAGE', discountValue: 25, applicableTo: 'ROOMS',
    validFrom: d('2026-12-01'), validTo: d('2026-12-27'),
  },
  {
    promoCode: 'NYE15',
    title: "New Year's Eve Dinner & Dance",
    description: 'Ring in the new year with a gala dinner, live band and a midnight countdown in our banquet hall. Book your table early and enjoy 15% off for groups of 6 or more.',
    bannerImageUrl: '/images/hotel/ballroom-blue-lighting.jpg',
    discountType: 'PERCENTAGE', discountValue: 15, applicableTo: 'DINING',
    validFrom: d('2026-12-01'), validTo: d('2026-12-31'),
  },
  {
    promoCode: 'AVURUDU20',
    title: 'Sinhala & Tamil New Year (Avurudu) Special',
    description: 'Welcome Avurudu in true Sri Lankan style: traditional kiribath and sweets, Avurudu games, Kandyan dancers and 20% off room stays. Early bird offer for 10-17 April 2027.',
    bannerImageUrl: '/images/hotel/kandyan-wes-dancers.jpg',
    discountType: 'PERCENTAGE', discountValue: 20, applicableTo: 'ROOMS',
    validFrom: d('2026-12-01'), validTo: d('2027-04-17'),
  },
  {
    promoCode: 'WEDDING150',
    title: 'Sri Lankan Wedding Package',
    description: 'Poruwa ceremony, homecoming or wedding reception in our elegantly decorated halls. Includes floral stage decor, welcome drinks and LKR 150,000 off any wedding package booked this season.',
    bannerImageUrl: '/images/hotel/ballroom-warm-gold.jpg',
    discountType: 'FIXED_AMOUNT', discountValue: 150000, applicableTo: 'HALLS',
    validFrom: d('2026-12-01'), validTo: d('2027-06-30'),
  },
  {
    promoCode: 'BATCH15',
    title: 'School Batch Party & Reunion',
    description: 'Get your old school friends together! Spacious hall, sound system, dance floor and a special buffet menu for batch parties, get-togethers and reunions of 50 guests or more - 15% off.',
    bannerImageUrl: '/images/hotel/ballroom-red-lighting.jpg',
    discountType: 'PERCENTAGE', discountValue: 15, applicableTo: 'HALLS',
    validFrom: d('2026-12-01'), validTo: d('2027-03-31'),
  },
  {
    promoCode: 'BUFFET10',
    title: 'Weekend Rice & Curry Buffet',
    description: 'A generous Sri Lankan spread every Saturday and Sunday: rice and curry, hoppers, string hoppers, devilled dishes and desserts. 10% off for families booking 4 or more seats.',
    bannerImageUrl: '/images/hotel/banquet-table-decor.jpg',
    discountType: 'PERCENTAGE', discountValue: 10, applicableTo: 'DINING',
    validFrom: d('2026-12-01'), validTo: d('2027-02-28'),
  },
];

async function main() {
  for (const o of OFFERS) {
    await prisma.offer.upsert({
      where: { promoCode: o.promoCode },
      update: { ...o, isActive: true },
      create: { ...o, isActive: true },
    });
    console.log('upserted', o.promoCode);
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
