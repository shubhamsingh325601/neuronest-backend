import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { MySchoolDto } from '@modules/schools/shared/my-school.dto';

/**
 * The caller's own school memberships — the primitive the mobile RoleGate reads to decide
 * which school context(s) and role(s) to offer. No ownership check beyond "is the caller":
 * every school-scoped role holds `school:read:self` for this exact lookup.
 */
@Injectable()
export class ListMySchoolsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<MySchoolDto[]> {
    const rows = await this.prisma.schoolUser.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: { school: { select: { name: true } } },
    });
    return rows.map(MySchoolDto.from);
  }
}
