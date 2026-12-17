-- CreateEnum
CREATE TYPE "ReviewOutcome" AS ENUM ('CONTINUE', 'ADJUST', 'ACHIEVED', 'DISCONTINUED');

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "childId" UUID NOT NULL,
    "goalId" UUID NOT NULL,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "outcome" "ReviewOutcome",
    "notes" TEXT,
    "reviewedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reviews_childId_scheduledFor_idx" ON "reviews"("childId", "scheduledFor");

-- CreateIndex
CREATE INDEX "reviews_goalId_idx" ON "reviews"("goalId");

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
