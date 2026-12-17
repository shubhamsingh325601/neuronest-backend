import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { assertStrategyExists } from '@modules/goals/shared/assert-strategy-exists';
import { CreateGoalDto } from '@modules/goals/shared/dto/create-goal.dto';
import { scheduleNextReview } from '@modules/reviews/shared/schedule-next-review';

/** `goal:write:own` — PARENT, their own child (no `childId` in the path — resolved from `parentId`). */
@Injectable()
export class CreateGoalOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async create(caller: AuthenticatedUser, dto: CreateGoalDto): Promise<GoalDto> {
    const child = await this.prisma.child.findUnique({
      where: { parentId: caller.id },
      select: { id: true },
    });
    if (!child) {
      throw new NotFoundException({
        code: 'CHILD_NOT_FOUND',
        message: 'Create your child profile before adding goals.',
      });
    }
    if (dto.strategyId) {
      await assertStrategyExists(this.prisma, dto.strategyId);
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const goal = await tx.goal.create({
        data: {
          childId: child.id,
          createdById: caller.id,
          title: dto.title.trim(),
          description: dto.description?.trim() || null,
          strategyId: dto.strategyId ?? null,
        },
      });
      await scheduleNextReview(tx, { childId: goal.childId, goalId: goal.id, from: goal.createdAt });
      return goal;
    });
    return GoalDto.from(row);
  }
}
