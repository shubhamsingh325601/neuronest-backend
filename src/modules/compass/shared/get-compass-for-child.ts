import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '@common/prisma/prisma.service';
import { computeCompass } from './compute-compass';
import { CompassDto } from './compass.dto';

/**
 * Fetches everything `computeCompass` needs for one child and maps the result into a
 * `CompassDto`. Shared by both the "own" and "class" routes, which differ only in how they
 * authorize `childId` — see `GetCompassOwnService`/`GetCompassClassService`.
 */
export async function getCompassForChild(prisma: PrismaService, childId: string): Promise<CompassDto> {
  const child = await prisma.child.findUnique({
    where: { id: childId },
    select: { id: true, name: true },
  });
  if (!child) {
    throw new NotFoundException({ code: 'CHILD_NOT_FOUND', message: 'No child with that id.' });
  }

  const [quickLogs, goals, reviews, observations] = await Promise.all([
    prisma.quickLog.findMany({ where: { childId }, select: { category: true, occurredAt: true } }),
    prisma.goal.findMany({ where: { childId }, select: { id: true, status: true } }),
    prisma.review.findMany({ where: { childId }, select: { goalId: true, outcome: true, completedAt: true } }),
    prisma.goalObservation.findMany({
      where: { goal: { childId } },
      select: { goalId: true, quickLog: { select: { category: true } } },
    }),
  ]);

  const { domains, overallScore } = computeCompass({
    quickLogs,
    goals,
    reviews,
    goalObservationCategories: observations.map((observation) => ({
      goalId: observation.goalId,
      category: observation.quickLog.category,
    })),
  });

  return {
    childId: child.id,
    childName: child.name,
    generatedAt: new Date(),
    domains,
    overallScore,
  };
}
