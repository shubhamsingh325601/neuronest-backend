import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { FourCircleReportDto } from '@modules/reports/shared/fourcircle-report.dto';
import { getFourCircleReportForChild } from '@modules/reports/shared/get-fourcircle-report-for-child';

/** `report:fourcircle:own` — PARENT's own child. */
@Injectable()
export class GetFourCircleReportOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async get(caller: AuthenticatedUser): Promise<FourCircleReportDto> {
    const child = await this.prisma.child.findUnique({
      where: { parentId: caller.id },
      select: { id: true },
    });
    if (!child) {
      throw new NotFoundException({
        code: 'CHILD_NOT_FOUND',
        message: 'No child found for this account yet.',
      });
    }
    return getFourCircleReportForChild(this.prisma, child.id);
  }
}
