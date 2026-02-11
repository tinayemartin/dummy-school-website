-- DropIndex
DROP INDEX "ResultRow_studentId_idx";

-- AlterTable
ALTER TABLE "ResultRow" ADD COLUMN     "term1Position" INTEGER,
ADD COLUMN     "term2Position" INTEGER,
ADD COLUMN     "term3Position" INTEGER;
