import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { StrategyDto } from '@modules/strategies/shared/strategy.dto';
import { ListStrategiesQueryDto } from './dto/list-strategies.query.dto';

/**
 * The Help Now strategy library (NeuroNestle M2.1/M2.2, `strategy:read`). No pagination - bounded
 * by business rule, same as `ListSchoolChildrenService`'s school roster. Optional `situationTag`
 * filter backs the M2.2 situation-based picker. Content is seeded, not authored through this API.
 */
@Injectable()
export class ListStrategiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListStrategiesQueryDto): Promise<StrategyDto[]> {
    const rows = await this.prisma.strategy.findMany({
      where: { isActive: true, ...(query.situationTag ? { situationTag: query.situationTag } : {}) },
      orderBy: [{ title: 'asc' }],
    });
    return rows.map(StrategyDto.from);
  }
}
