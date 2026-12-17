import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { FourCircleReportDto } from '@modules/reports/shared/fourcircle-report.dto';
import { assertFourCircleClassChildAccess } from '@modules/reports/shared/assert-fourcircle-class-child-access';
import { getFourCircleReportForChild } from '@modules/reports/shared/get-fourcircle-report-for-child';

/** `report:fourcircle:class` — a SENCo/Practice Lead's view of a child's Four-Circle Impact Report. */
@Injectable()
export class GetFourCircleReportClassService {
  constructor(private readonly prisma: PrismaService) {}

  async get(childId: string, caller: AuthenticatedUser): Promise<FourCircleReportDto> {
    await assertFourCircleClassChildAccess(this.prisma, childId, caller);
    return getFourCircleReportForChild(this.prisma, childId);
  }
}
