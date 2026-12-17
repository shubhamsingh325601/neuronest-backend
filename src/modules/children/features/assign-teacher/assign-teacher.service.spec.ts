import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { AssignTeacherService } from './assign-teacher.service';

describe('AssignTeacherService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    user: { findUnique: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn(), create: jest.fn() },
  };
  let service: AssignTeacherService;

  const sencoAdmin: AuthenticatedUser = {
    id: 'senco-1',
    email: 'senco@example.com',
    role: Role.SENCO_ADMIN,
    status: 'ACTIVE' as never,
  };
  const dto = { teacherId: 'teacher-1' };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [AssignTeacherService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(AssignTeacherService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.assign('child-1', dto, sencoAdmin)).rejects.toThrow(NotFoundException);
  });

  it('404s when the child has no school (a legacy parent-only child)', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: null });

    await expect(service.assign('child-1', dto, sencoAdmin)).rejects.toThrow(NotFoundException);
  });

  it('forbids a SENCO_ADMIN who is not a member of the child\'s school', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValueOnce(null);

    await expect(service.assign('child-1', dto, sencoAdmin)).rejects.toThrow(ForbiddenException);
  });

  it('404s when the target user does not exist or is not a TEACHER_TA', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValueOnce({ id: 'su-senco' });
    prisma.user.findUnique.mockResolvedValue({ id: 'teacher-1', role: Role.COVER_STAFF });

    await expect(service.assign('child-1', dto, sencoAdmin)).rejects.toThrow(NotFoundException);
  });

  it("rejects a teacher who does not belong to the child's school", async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValueOnce({ id: 'su-senco' }).mockResolvedValueOnce(null);
    prisma.user.findUnique.mockResolvedValue({ id: 'teacher-1', role: Role.TEACHER_TA });

    await expect(service.assign('child-1', dto, sencoAdmin)).rejects.toThrow(ConflictException);
  });

  it('rejects a duplicate assignment', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValueOnce({ id: 'su-senco' }).mockResolvedValueOnce({ id: 'su-teacher' });
    prisma.user.findUnique.mockResolvedValue({ id: 'teacher-1', role: Role.TEACHER_TA });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(service.assign('child-1', dto, sencoAdmin)).rejects.toThrow(ConflictException);
  });

  it('creates the assignment when every check passes', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValueOnce({ id: 'su-senco' }).mockResolvedValueOnce({ id: 'su-teacher' });
    prisma.user.findUnique.mockResolvedValue({ id: 'teacher-1', role: Role.TEACHER_TA });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue(null);
    prisma.teacherChildAssignment.create.mockResolvedValue({
      id: 'assignment-1',
      teacherId: 'teacher-1',
      childId: 'child-1',
      assignedById: 'senco-1',
      createdAt: new Date(),
    });

    const result = await service.assign('child-1', dto, sencoAdmin);

    expect(prisma.teacherChildAssignment.create).toHaveBeenCalledWith({
      data: { teacherId: 'teacher-1', childId: 'child-1', assignedById: 'senco-1' },
    });
    expect(result.id).toBe('assignment-1');
  });
});
