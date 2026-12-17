import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { GoalObservationDto } from '@modules/goals/shared/goal-observation.dto';
import { LinkGoalObservationDto } from '@modules/goals/shared/dto/link-goal-observation.dto';

/**
 * `goal:write:own` — links a QuickLog observation to a goal (the "observation→action link",
 * NEURONESTLE_PLAN.md §6). Link-only: no unlink support yet, same documented gap as
 * TeacherChildAssignment.
 */
@Injectable()
export class LinkGoalObservationOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async link(
    goalId: string,
    caller: AuthenticatedUser,
    dto: LinkGoalObservationDto,
  ): Promise<GoalObservationDto> {
    const goal = await this.prisma.goal.findUnique({
      where: { id: goalId },
      include: { child: { select: { parentId: true } } },
    });
    if (!goal) {
      throw new NotFoundException({ code: 'GOAL_NOT_FOUND', message: 'No goal with that id.' });
    }
    if (goal.child.parentId !== caller.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'You do not have permission to access this resource.',
      });
    }

    const quickLog = await this.prisma.quickLog.findUnique({
      where: { id: dto.quickLogId },
      select: { id: true, childId: true },
    });
    if (!quickLog || quickLog.childId !== goal.childId) {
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
