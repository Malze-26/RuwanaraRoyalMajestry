-- CreateEnum
CREATE TYPE "HallVisitStatus" AS ENUM ('REQUESTED', 'CONFIRMED', 'VISITED', 'CANCELLED', 'NO_SHOW');

-- CreateTable
CREATE TABLE "HallVisits" (
    "id" SERIAL NOT NULL,
    "visitReference" VARCHAR(30) NOT NULL,
    "customerId" INTEGER NOT NULL,
    "hallId" INTEGER NOT NULL,
    "visitDate" DATE NOT NULL,
    "startTime" TIME(0) NOT NULL,
    "endTime" TIME(0) NOT NULL,
    "contactPhone" VARCHAR(30),
    "customerNote" TEXT,
    "staffNote" TEXT,
    "status" "HallVisitStatus" NOT NULL DEFAULT 'REQUESTED',
    "statusUpdatedAt" TIMESTAMP(3),
    "handledById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HallVisits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HallVisits_visitReference_key" ON "HallVisits"("visitReference");

-- CreateIndex
CREATE INDEX "HallVisits_customerId_status_idx" ON "HallVisits"("customerId", "status");

-- CreateIndex
CREATE INDEX "HallVisits_hallId_visitDate_status_idx" ON "HallVisits"("hallId", "visitDate", "status");

-- AddForeignKey
ALTER TABLE "HallVisits" ADD CONSTRAINT "HallVisits_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HallVisits" ADD CONSTRAINT "HallVisits_hallId_fkey" FOREIGN KEY ("hallId") REFERENCES "Halls"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HallVisits" ADD CONSTRAINT "HallVisits_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
