-- CreateEnum
CREATE TYPE "QuickLogCategory" AS ENUM ('BEHAVIOUR', 'MOOD', 'SENSORY', 'COMMUNICATION', 'OTHER');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'ACHIEVED', 'DISCONTINUED');

-- CreateTable
CREATE TABLE "quick_logs" (
    "id" UUID NOT NULL,
    "childId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "category" "QuickLogCategory" NOT NULL,
    "note" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quick_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "strategies" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "situationTag" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "strategies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goals" (
    "id" UUID NOT NULL,
    "childId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "strategyId" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goal_observations" (
    "id" UUID NOT NULL,
    "goalId" UUID NOT NULL,
    "quickLogId" UUID NOT NULL,
    "linkedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_observations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quick_logs_childId_occurredAt_idx" ON "quick_logs"("childId", "occurredAt");

-- CreateIndex
CREATE INDEX "strategies_situationTag_idx" ON "strategies"("situationTag");

-- CreateIndex
CREATE INDEX "goals_childId_status_idx" ON "goals"("childId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "goal_observations_goalId_quickLogId_key" ON "goal_observations"("goalId", "quickLogId");

-- CreateIndex
CREATE INDEX "goal_observations_quickLogId_idx" ON "goal_observations"("quickLogId");

-- AddForeignKey
ALTER TABLE "quick_logs" ADD CONSTRAINT "quick_logs_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quick_logs" ADD CONSTRAINT "quick_logs_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_strategyId_fkey" FOREIGN KEY ("strategyId") REFERENCES "strategies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_observations" ADD CONSTRAINT "goal_observations_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_observations" ADD CONSTRAINT "goal_observations_quickLogId_fkey" FOREIGN KEY ("quickLogId") REFERENCES "quick_logs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_observations" ADD CONSTRAINT "goal_observations_linkedById_fkey" FOREIGN KEY ("linkedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
