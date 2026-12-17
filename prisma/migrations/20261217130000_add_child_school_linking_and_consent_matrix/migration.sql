-- CreateEnum
CREATE TYPE "ConsentCategory" AS ENUM ('QUICK_LOGS', 'STRATEGIES', 'GOALS', 'REVIEWS', 'PASSPORT');

-- AlterTable
ALTER TABLE "children" ALTER COLUMN "parentId" DROP NOT NULL;
ALTER TABLE "children" ADD COLUMN "schoolId" UUID;

-- CreateTable
CREATE TABLE "teacher_child_assignments" (
    "id" UUID NOT NULL,
    "teacherId" UUID NOT NULL,
    "childId" UUID NOT NULL,
    "assignedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teacher_child_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "child_consent_grants" (
    "id" UUID NOT NULL,
    "childId" UUID NOT NULL,
    "category" "ConsentCategory" NOT NULL,
    "grantedById" UUID NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "child_consent_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "teacher_child_assignments_teacherId_childId_key" ON "teacher_child_assignments"("teacherId", "childId");

-- CreateIndex
CREATE INDEX "teacher_child_assignments_childId_idx" ON "teacher_child_assignments"("childId");

-- CreateIndex
CREATE UNIQUE INDEX "child_consent_grants_childId_category_key" ON "child_consent_grants"("childId", "category");

-- CreateIndex
CREATE INDEX "child_consent_grants_childId_idx" ON "child_consent_grants"("childId");

-- AddForeignKey
ALTER TABLE "children" ADD CONSTRAINT "children_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_child_assignments" ADD CONSTRAINT "teacher_child_assignments_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_child_assignments" ADD CONSTRAINT "teacher_child_assignments_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_child_assignments" ADD CONSTRAINT "teacher_child_assignments_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_consent_grants" ADD CONSTRAINT "child_consent_grants_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_consent_grants" ADD CONSTRAINT "child_consent_grants_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
