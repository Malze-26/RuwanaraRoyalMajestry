-- CreateEnum
CREATE TYPE "GalleryCategory" AS ENUM ('HOTEL', 'ROOMS', 'BANQUET_HALLS', 'RESTAURANT', 'POOLS', 'FACILITIES', 'EVENTS');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "RoomStatus" ADD VALUE 'CLEANING';
ALTER TYPE "RoomStatus" ADD VALUE 'OUT_OF_SERVICE';

-- AlterTable
ALTER TABLE "Facilities" ADD COLUMN     "displayOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "iconUrl" TEXT;

-- AlterTable
ALTER TABLE "Feedback" ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "RoomStatusAuditLogs" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "previousStatus" "RoomStatus" NOT NULL,
    "newStatus" "RoomStatus" NOT NULL,
    "reason" VARCHAR(255),
    "changedById" INTEGER NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoomStatusAuditLogs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotelInfo" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "name" VARCHAR(150) NOT NULL,
    "tagline" VARCHAR(255),
    "address" TEXT NOT NULL,
    "city" VARCHAR(100),
    "country" VARCHAR(100),
    "phone1" VARCHAR(30) NOT NULL,
    "phone2" VARCHAR(30),
    "email" VARCHAR(150) NOT NULL,
    "mapEmbedUrl" TEXT,
    "checkInTime" VARCHAR(10),
    "checkOutTime" VARCHAR(10),
    "logoUrl" TEXT,
    "updatedBy" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HotelInfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AboutContent" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "title" VARCHAR(200) NOT NULL,
    "overview" TEXT NOT NULL,
    "history" TEXT,
    "vision" TEXT,
    "mission" TEXT,
    "imageUrl" TEXT,
    "updatedBy" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AboutContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HeroSlides" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "subtitle" VARCHAR(300),
    "imageUrl" TEXT NOT NULL,
    "buttonText" VARCHAR(50),
    "buttonLink" VARCHAR(255),
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HeroSlides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomeHighlights" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL,
    "icon" VARCHAR(100),
    "imageUrl" TEXT,
    "linkUrl" VARCHAR(255),
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HomeHighlights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GalleryImages" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(150),
    "imageUrl" TEXT NOT NULL,
    "altText" VARCHAR(255),
    "category" "GalleryCategory" NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "uploadedBy" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GalleryImages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacilityImages" (
    "id" SERIAL NOT NULL,
    "facilityId" INTEGER NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "altText" VARCHAR(255),
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FacilityImages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacilityHours" (
    "id" SERIAL NOT NULL,
    "facilityId" INTEGER NOT NULL,
    "dayOfWeek" SMALLINT NOT NULL,
    "openTime" VARCHAR(10),
    "closeTime" VARCHAR(10),
    "isClosed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "FacilityHours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialLinks" (
    "id" SERIAL NOT NULL,
    "platform" VARCHAR(50) NOT NULL,
    "url" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "SocialLinks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Faqs" (
    "id" SERIAL NOT NULL,
    "question" VARCHAR(300) NOT NULL,
    "answer" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Faqs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RoomStatusAuditLogs_roomId_changedAt_idx" ON "RoomStatusAuditLogs"("roomId", "changedAt");

-- CreateIndex
CREATE INDEX "RoomStatusAuditLogs_changedById_idx" ON "RoomStatusAuditLogs"("changedById");

-- CreateIndex
CREATE INDEX "GalleryImages_category_idx" ON "GalleryImages"("category");

-- CreateIndex
CREATE INDEX "FacilityImages_facilityId_idx" ON "FacilityImages"("facilityId");

-- CreateIndex
CREATE UNIQUE INDEX "FacilityHours_facilityId_dayOfWeek_key" ON "FacilityHours"("facilityId", "dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "SocialLinks_platform_key" ON "SocialLinks"("platform");

-- AddForeignKey
ALTER TABLE "RoomStatusAuditLogs" ADD CONSTRAINT "RoomStatusAuditLogs_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomStatusAuditLogs" ADD CONSTRAINT "RoomStatusAuditLogs_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelInfo" ADD CONSTRAINT "HotelInfo_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AboutContent" ADD CONSTRAINT "AboutContent_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryImages" ADD CONSTRAINT "GalleryImages_uploadedBy_fkey" FOREIGN KEY ("uploadedBy") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacilityImages" ADD CONSTRAINT "FacilityImages_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facilities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacilityHours" ADD CONSTRAINT "FacilityHours_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facilities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
