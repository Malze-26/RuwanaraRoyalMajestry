-- AlterTable: admin-uploaded photo galleries for halls and hall packages (additive, safe for existing rows)
ALTER TABLE "Halls" ADD COLUMN "images" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "HallPackages" ADD COLUMN "images" TEXT[] DEFAULT ARRAY[]::TEXT[];
