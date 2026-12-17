import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { LoadReportDto } from '@modules/reports/shared/load-report.dto';

const RECENT_WINDOW_DAYS = 14;

/** `report:load:own` — TEACHER_TA's own current load, one row. */
@Injectable()
export class GetLoadReportOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async get(caller: AuthenticatedUser): Promise<LoadReportDto> {
    const [teacher, assignments] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: caller.id }, select: { name: true } }),
      this.prisma.teacherChildAssignment.findMany({ where: { teacherId: caller.id }, select: { childId: true } }),
    ]);

    const childIds = [...new Set(assignments.map((a) => a.childId))];
    if (childIds.length === 0) {
      return {
        schoolId: null,
        generatedAt: new Date(),
        rows: [{ teacherId: caller.id, teacherName: teacher.name, assignedChildCount: 0, activeGoalCount: 0, pendingReviewCount: 0, recentQuickLogCount: 0 }],
      };
    }

    const since = new Date();
    since.setDate(since.getDate() - RECENT_WINDOW_DAYS);

    const [activeGoalCount, pendingReviewCount, recentQuickLogCount] = await Promise.all([
      this.prisma.goal.count({ where: { childId: { in: childIds }, status: 'ACTIVE' } }),
      this.prisma.review.count({ where: { childId: { in: childIds }, completedAt: null } }),
      this.prisma.quickLog.count({ where: { childId: { in: childIds }, occurredAt: { gte: since } } }),
    ]);

    return {
      schoolId: null,
      generatedAt: new Date(),
      rows: [
        {
          teacherId: caller.id,
          teacherName: teacher.name,
          assignedChildCount: childIds.length,
          activeGoalCount,
          pendingReviewCount,
          recentQuickLogCount,
        },
      ],
    };
  }
}
