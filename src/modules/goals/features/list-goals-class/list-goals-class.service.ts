import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { assertGoalClassChildAccess } from '@modules/goals/shared/assert-goal-class-child-access';

/** `goal:write:class` — also gates reading a child's goals back. No pagination - bounded by business rule. */
@Injectable()
export class ListGoalsClassService {
  constructor(private readonly prisma: PrismaService) {}

  async list(childId: string, caller: AuthenticatedUser): Promise<GoalDto[]> {
    await assertGoalClassChildAccess(this.prisma, childId, caller);

    const rows = await this.prisma.goal.findMany({
      where: { childId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(GoalDto.from);
  }
}
