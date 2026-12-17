import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';

/**
 * Distinct situation tags across active strategies (NeuroNestle M2.2 — `strategy:read`).
 * Backs the "Help Now" picker: pick a situation card, then list its strategies via
 * `GET /v1/strategies?situationTag=...`.
 */
@Injectable()
export class ListSituationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<string[]> {
    const rows = await this.prisma.strategy.findMany({
      where: { isActive: true, situationTag: { not: null } },
      select: { situationTag: true },
      distinct: ['situationTag'],
      orderBy: [{ situationTag: 'asc' }],
    });
    return rows.map((row) => row.situationTag as string);
  }
}
