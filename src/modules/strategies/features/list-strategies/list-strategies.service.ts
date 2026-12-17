import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { StrategyDto } from '@modules/strategies/shared/strategy.dto';

/**
 * The Help Now strategy library (NeuroNestle M2.1, `strategy:read`). No pagination - bounded
 * by business rule, same as `ListSchoolChildrenService`'s school roster. Content is seeded,
 * not authored through this API - the picker UI and real copy are M2.2.
 */
@Injectable()
export class ListStrategiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<StrategyDto[]> {
    const rows = await this.prisma.strategy.findMany({
      where: { isActive: true },
      orderBy: [{ title: 'asc' }],
    });
    return rows.map(StrategyDto.from);
  }
}
