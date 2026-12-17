import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { assertCanManageSchoolChildren } from '@modules/schools/shared/assert-school-child-access';
import { LoadReportDto } from '@modules/reports/shared/load-report.dto';
import { buildLoadReportSchool } from '@modules/reports/shared/build-load-report';

const RECENT_WINDOW_DAYS = 14;

/** `report:load:school` — SENCO_ADMIN/PRACTICE_LEAD, every teacher at the school. */
@Injectable()
export class GetLoadReportSchoolService {
  constructor(private readonly prisma: PrismaService) {}

  async get(schoolId: string, caller: AuthenticatedUser): Promise<LoadReportDto> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }
    await assertCanManageSchoolChildren(this.prisma, schoolId, caller);

    const assignmentRows = await this.prisma.teacherChildAssignment.findMany({
      where: { child: { schoolId } },
      select: { teacherId: true, childId: true, teacher: { select: { name: true } } },
    });
    if (assignmentRows.length === 0) {
      return { schoolId, generatedAt: new Date(), rows: [] };
    }

    const assignments = assignmentRows.map((row) => ({
      teacherId: row.teacherId,
      childId: row.childId,
      teacherName: row.teacher.name,
    }));
    const childIds = [...new Set(assignments.map((a) => a.childId))];

    const since = new Date();
    since.setDate(since.getDate() - RECENT_WINDOW_DAYS);

    const [activeGoals, pendingReviews, recentQuickLogs] = await Promise.all([
      this.prisma.goal.findMany({ where: { childId: { in: childIds }, status: 'ACTIVE' }, select: { childId: true } }),
      this.prisma.review.findMany({ where: { childId: { in: childIds }, completedAt: null }, select: { childId: true } }),
      this.prisma.quickLog.findMany({
        where: { childId: { in: childIds }, occurredAt: { gte: since } },
        select: { childId: true },
      }),
    ]);

    return buildLoadReportSchool(schoolId, assignments, activeGoals, pendingReviews, recentQuickLogs);
  }
}
