import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { GoalObservationDto } from '@modules/goals/shared/goal-observation.dto';
import { assertGoalClassChildAccess } from '@modules/goals/shared/assert-goal-class-child-access';
import { LinkGoalObservationDto } from '@modules/goals/shared/dto/link-goal-observation.dto';

/** `goal:write:class` — the observation→action link, staff side. Link-only, no unlink yet. */
@Injectable()
export class LinkGoalObservationClassService {
  constructor(private readonly prisma: PrismaService) {}

  async link(
    childId: string,
    goalId: string,
    caller: AuthenticatedUser,
    dto: LinkGoalObservationDto,
  ): Promise<GoalObservationDto> {
    await assertGoalClassChildAccess(this.prisma, childId, caller);

    const goal = await this.prisma.goal.findUnique({ where: { id: goalId } });
    if (!goal || goal.childId !== childId) {
      throw new NotFoundException({ code: 'GOAL_NOT_FOUND', message: 'No goal with that id for this child.' });
    }

    const quickLog = await this.prisma.quickLog.findUnique({
      where: { id: dto.quickLogId },
      select: { id: true, childId: true },
    });
    if (!quickLog || quickLog.childId !== childId) {
      throw new NotFoundException({
        code: 'QUICK_LOG_NOT_FOUND',
        message: "No quick log with that id for this goal's child.",
      });
    }

    const existing = await this.prisma.goalObservation.findUnique({
      where: { goalId_quickLogId: { goalId, quickLogId: dto.quickLogId } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException({
        code: 'OBSERVATION_ALREADY_LINKED',
        message: 'This observation is already linked to this goal.',
      });
    }

    const row = await this.prisma.goalObservation.create({
      data: { goalId, quickLogId: dto.quickLogId, linkedById: caller.id },
    });
    return GoalObservationDto.from(row);
  }
}
