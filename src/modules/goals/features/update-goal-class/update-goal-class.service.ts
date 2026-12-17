import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { assertGoalClassChildAccess } from '@modules/goals/shared/assert-goal-class-child-access';
import { assertStrategyExists } from '@modules/goals/shared/assert-strategy-exists';
import { UpdateGoalDto } from '@modules/goals/shared/dto/update-goal.dto';

/** `goal:write:class` — SENCO_ADMIN/PRACTICE_LEAD (school) or TEACHER_TA (class assignment). */
@Injectable()
export class UpdateGoalClassService {
  constructor(private readonly prisma: PrismaService) {}

  async update(
    childId: string,
    goalId: string,
    caller: AuthenticatedUser,
    dto: UpdateGoalDto,
  ): Promise<GoalDto> {
    await assertGoalClassChildAccess(this.prisma, childId, caller);

    const goal = await this.prisma.goal.findUnique({ where: { id: goalId } });
    if (!goal || goal.childId !== childId) {
      throw new NotFoundException({ code: 'GOAL_NOT_FOUND', message: 'No goal with that id for this child.' });
    }
    if (dto.strategyId) {
      await assertStrategyExists(this.prisma, dto.strategyId);
    }

    const data: Record<string, string | null> = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description.trim() || null;
    if (dto.strategyId !== undefined) data.strategyId = dto.strategyId;
    if (dto.status !== undefined) data.status = dto.status;
    if (Object.keys(data).length === 0) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Provide at least one field to update.',
      });
    }

    const updated = await this.prisma.goal.update({ where: { id: goalId }, data });
    return GoalDto.from(updated);
  }
}
