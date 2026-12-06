-- AlterTable
ALTER TABLE "OfferAnalysis" ADD COLUMN "sourceType" TEXT NOT NULL DEFAULT 'PASTE';
ALTER TABLE "OfferAnalysis" ADD COLUMN "fileName" TEXT;
ALTER TABLE "OfferAnalysis" ADD COLUMN "verdict" TEXT;
ALTER TABLE "OfferAnalysis" ADD COLUMN "guidance" TEXT;
