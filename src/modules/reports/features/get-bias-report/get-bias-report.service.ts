import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { assertCanManageSchoolChildren } from '@modules/schools/shared/assert-school-child-access';
import { BiasReportDto } from '@modules/reports/shared/bias-report.dto';
import { buildBiasReport } from '@modules/reports/shared/build-bias-report';

const ACTIVITY_WINDOW_DAYS = 30;

/** `report:bias` — SENCO_ADMIN/PRACTICE_LEAD, school-wide. */
@Injectable()
export class GetBiasReportService {
  constructor(private readonly prisma: PrismaService) {}

  async get(schoolId: string, caller: AuthenticatedUser): Promise<BiasReportDto> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }
    await assertCanManageSchoolChildren(this.prisma, schoolId, caller);

    const since = new Date();
    since.setDate(since.getDate() - ACTIVITY_WINDOW_DAYS);

    const children = await this.prisma.child.findMany({
      where: { schoolId },
      select: {
        gender: true,
        quickLogs: { where: { occurredAt: { gte: since } }, select: { id: true } },
        goals: { where: { status: 'ACTIVE' }, select: { id: true } },
        reviews: { where: { completedAt: { not: null } }, select: { id: true } },
      },
    });

    return buildBiasReport(schoolId, children);
  }
}
