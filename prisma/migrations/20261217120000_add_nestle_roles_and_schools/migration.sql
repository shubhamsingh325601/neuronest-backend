-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'SENCO_ADMIN';
ALTER TYPE "Role" ADD VALUE 'TEACHER_TA';
ALTER TYPE "Role" ADD VALUE 'COVER_STAFF';
ALTER TYPE "Role" ADD VALUE 'CHILD';
ALTER TYPE "Role" ADD VALUE 'PRACTICE_LEAD';
ALTER TYPE "Role" ADD VALUE 'PLATFORM_ADMIN';

-- CreateTable
CREATE TABLE "schools" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "schools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_users" (
    "id" UUID NOT NULL,
    "schoolId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "school_users_userId_idx" ON "school_users"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "school_users_schoolId_userId_role_key" ON "school_users"("schoolId", "userId", "role");

-- AddForeignKey
ALTER TABLE "school_users" ADD CONSTRAINT "school_users_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_users" ADD CONSTRAINT "school_users_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
