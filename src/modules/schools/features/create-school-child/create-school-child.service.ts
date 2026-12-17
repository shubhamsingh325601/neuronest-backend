import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { ChildDto } from '@modules/children/shared/child.dto';
import { CreateChildDto } from '@modules/children/features/create-child/dto/create-child.dto';
import { assertCanManageSchoolChildren } from '@modules/schools/shared/assert-school-child-access';

/**
 * SENCo-admin, Practice Lead, or platform admin adds a child at a school (NeuroNestle
 * M1.3 — NEURONESTLE_PLAN.md §M1.3's "SENCo can add children"). Unlike `CreateChildService`
 * (the parent's own self-registration, `child:create:self`), this child has `schoolId` set
 * and `parentId` left null — no parent account is linked yet.
 */
@Injectable()
export class CreateSchoolChildService {
  constructor(private readonly prisma: PrismaService) {}

  async create(schoolId: string, dto: CreateChildDto, caller: AuthenticatedUser): Promise<ChildDto> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }
    await assertCanManageSchoolChildren(this.prisma, schoolId, caller);

    const child = await this.prisma.child.create({
      data: {
        schoolId,
        name: dto.name.trim(),
        dateOfBirth: new Date(dto.dateOfBirth),
      },
    });
    return ChildDto.from(child);
  }
}
