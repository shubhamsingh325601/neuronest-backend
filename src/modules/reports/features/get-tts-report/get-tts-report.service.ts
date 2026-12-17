import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { assertCanManageSchoolChildren } from '@modules/schools/shared/assert-school-child-access';
import { TtsReportDto } from '@modules/reports/shared/tts-report.dto';
import { buildTtsReport } from '@modules/reports/shared/build-tts-report';

/** `report:tts` — SENCO_ADMIN/PRACTICE_LEAD, school-wide. */
@Injectable()
export class GetTtsReportService {
  constructor(private readonly prisma: PrismaService) {}

  async get(schoolId: string, caller: AuthenticatedUser): Promise<TtsReportDto> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }
    await assertCanManageSchoolChildren(this.prisma, schoolId, caller);

    const goals = await this.prisma.goal.findMany({
      where: { child: { schoolId } },
      select: {
        id: true,
        childId: true,
        title: true,
        createdAt: true,
        observations: { select: { quickLog: { select: { occurredAt: true } } } },
      },
    });

    return buildTtsReport(schoolId, goals);
  }
}
