import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '@common/prisma/prisma.service';

/** 404s unless `strategyId` names an active Strategy — shared by every goal create/update. */
export async function assertStrategyExists(prisma: PrismaService, strategyId: string): Promise<void> {
  const strategy = await prisma.strategy.findFirst({
    where: { id: strategyId, isActive: true },
    select: { id: true },
  });
  if (!strategy) {
    throw new NotFoundException({ code: 'STRATEGY_NOT_FOUND', message: 'No active strategy with that id.' });
  }
}
