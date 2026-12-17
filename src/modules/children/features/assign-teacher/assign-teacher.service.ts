import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { TeacherChildAssignmentDto } from '@modules/children/shared/teacher-child-assignment.dto';
import { assertCanManageSchoolChildren } from '@modules/schools/shared/assert-school-child-access';
import { AssignTeacherDto } from './dto/assign-teacher.dto';

/**
 * SENCo/Practice Lead/platform admin assigns a TEACHER_TA to a child at their school
 * (NeuroNestle M1.3 — NEURONESTLE_PLAN.md §M1.3's "assign teachers"). Creates the join row
 * a TEACHER_TA's `child:read:class` scopes against. A child with no `schoolId` (a legacy
 * parent-only child) has no school to assign a teacher at.
 */
@Injectable()
export class AssignTeacherService {
  constructor(private readonly prisma: PrismaService) {}

  async assign(
    childId: string,
    dto: AssignTeacherDto,
    caller: AuthenticatedUser,
  ): Promise<TeacherChildAssignmentDto> {
    const child = await this.prisma.child.findUnique({
      where: { id: childId },
      select: { id: true, schoolId: true },
    });
    if (!child || !child.schoolId) {
      throw new NotFoundException({ code: 'CHILD_NOT_FOUND', message: 'No child with that id.' });
    }
    await assertCanManageSchoolChildren(this.prisma, child.schoolId, caller);

    const teacher = await this.prisma.user.findUnique({
      where: { id: dto.teacherId },
      select: { id: true, role: true },
    });
    if (!teacher || teacher.role !== Role.TEACHER_TA) {
      throw new NotFoundException({ code: 'TEACHER_NOT_FOUND', message: 'No teacher with that id.' });
    }
    const membership = await this.prisma.schoolUser.findFirst({
      where: { schoolId: child.schoolId, userId: teacher.id, role: Role.TEACHER_TA },
      select: { id: true },
    });
    if (!membership) {
      throw new ConflictException({
        code: 'TEACHER_NOT_AT_SCHOOL',
        message: "This teacher does not belong to the child's school.",
      });
    }

    const existing = await this.prisma.teacherChildAssignment.findUnique({
      where: { teacherId_childId: { teacherId: teacher.id, childId } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException({
        code: 'TEACHER_ALREADY_ASSIGNED',
        message: 'This teacher is already assigned to this child.',
      });
    }

    const assignment = await this.prisma.teacherChildAssignment.create({
      data: { teacherId: teacher.id, childId, assignedById: caller.id },
    });
    return TeacherChildAssignmentDto.from(assignment);
  }
}
