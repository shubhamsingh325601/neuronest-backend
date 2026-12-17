import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '@common/prisma/prisma.service';
import { buildFourCircleReport } from './build-fourcircle-report';
import { FourCircleReportDto } from './fourcircle-report.dto';

/**
 * Fetches everything `buildFourCircleReport` needs for one child. Same data shape as
 * `getCompassForChild` — shared by the "own" and "class" routes, which differ only in how
 * they authorize `childId`.
 */
export async function getFourCircleReportForChild(prisma: PrismaService, childId: string): Promise<FourCircleReportDto> {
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

  return buildFourCircleReport({
    childId: child.id,
    childName: child.name,
    quickLogs,
    goals,
    reviews,
    goalObservationCategories: observations.map((observation) => ({
      goalId: observation.goalId,
      category: observation.quickLog.category,
    })),
  });
}
