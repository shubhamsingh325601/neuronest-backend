-- CreateEnum
CREATE TYPE "AdhdFeedbackResponse" AS ENUM ('IMPROVED', 'NO_CHANGE', 'WORSE', 'SIDE_EFFECTS');

-- CreateTable
CREATE TABLE "adhd_feedback_entries" (
    "id" UUID NOT NULL,
    "childId" UUID NOT NULL,
    "recordedById" UUID NOT NULL,
    "doseDescription" TEXT NOT NULL,
    "response" "AdhdFeedbackResponse" NOT NULL,
    "notes" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "adhd_feedback_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "adhd_feedback_entries_childId_recordedAt_idx" ON "adhd_feedback_entries"("childId", "recordedAt");

-- AddForeignKey
ALTER TABLE "adhd_feedback_entries" ADD CONSTRAINT "adhd_feedback_entries_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adhd_feedback_entries" ADD CONSTRAINT "adhd_feedback_entries_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
