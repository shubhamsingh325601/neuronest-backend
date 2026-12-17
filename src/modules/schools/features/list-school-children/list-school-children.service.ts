import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { ChildDto } from '@modules/children/shared/child.dto';
import { assertCanManageSchoolChildren } from '@modules/schools/shared/assert-school-child-access';

/**
 * A school's full children roster (NeuroNestle M1.3, `child:read:school`). Same ownership
 * shape as `ListSchoolMembersService`. No pagination - bounded by business rule, same as a
 * school's staff roster.
 */
@Injectable()
export class ListSchoolChildrenService {
  constructor(private readonly prisma: PrismaService) {}

  async list(schoolId: string, caller: AuthenticatedUser): Promise<ChildDto[]> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }
    await assertCanManageSchoolChildren(this.prisma, schoolId, caller);

    const rows = await this.prisma.child.findMany({
      where: { schoolId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(ChildDto.from);
  }
}
