import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { GoalDto } from '@modules/goals/shared/goal.dto';

/**
 * `goal:write:own` — PARENT's own child's goals. No pagination - bounded by business rule,
 * same as a child's quick-log list. An empty list (no child yet) is a normal read result,
 * not an error.
 */
@Injectable()
export class ListGoalsOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async list(caller: AuthenticatedUser): Promise<GoalDto[]> {
    const child = await this.prisma.child.findUnique({
      where: { parentId: caller.id },
      select: { id: true },
    });
    if (!child) {
      return [];
    }

    const rows = await this.prisma.goal.findMany({
      where: { childId: child.id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(GoalDto.from);
  }
}
