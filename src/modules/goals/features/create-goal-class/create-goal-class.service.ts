import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { assertGoalClassChildAccess } from '@modules/goals/shared/assert-goal-class-child-access';
import { assertStrategyExists } from '@modules/goals/shared/assert-strategy-exists';
import { CreateGoalDto } from '@modules/goals/shared/dto/create-goal.dto';

/** `goal:write:class` — SENCO_ADMIN/PRACTICE_LEAD (school) or TEACHER_TA (class assignment). */
@Injectable()
export class CreateGoalClassService {
  constructor(private readonly prisma: PrismaService) {}

  async create(childId: string, caller: AuthenticatedUser, dto: CreateGoalDto): Promise<GoalDto> {
    await assertGoalClassChildAccess(this.prisma, childId, caller);
    if (dto.strategyId) {
      await assertStrategyExists(this.prisma, dto.strategyId);
    }

    const row = await this.prisma.goal.create({
      data: {
        childId,
        createdById: caller.id,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        strategyId: dto.strategyId ?? null,
      },
    });
    return GoalDto.from(row);
  }
}
