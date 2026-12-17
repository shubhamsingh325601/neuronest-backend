import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListSchoolChildrenService } from './list-school-children.service';

describe('ListSchoolChildrenService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    child: { findMany: jest.fn() },
  };
  let service: ListSchoolChildrenService;

  const platformAdmin: AuthenticatedUser = {
    id: 'admin-1',
    email: 'admin@example.com',
    role: Role.PLATFORM_ADMIN,
    status: 'ACTIVE' as never,
  };
  const sencoAdmin: AuthenticatedUser = {
    id: 'senco-1',
    email: 'senco@example.com',
    role: Role.SENCO_ADMIN,
    status: 'ACTIVE' as never,
  };
  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListSchoolChildrenService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListSchoolChildrenService);
  });

  it('404s when the school does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue(null);

    await expect(service.list('school-1', platformAdmin)).rejects.toThrow(NotFoundException);
  });

  it('forbids a role with no school-management standing (e.g. TEACHER_TA)', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });

    await expect(service.list('school-1', teacher)).rejects.toThrow(ForbiddenException);
  });

  it('forbids a SENCO_ADMIN who is not a member of that school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(service.list('school-1', sencoAdmin)).rejects.toThrow(ForbiddenException);
  });

  it("lets a PLATFORM_ADMIN read any school's children roster", async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.child.findMany.mockResolvedValue([
      {
        id: 'child-1',
        parentId: null,
        schoolId: 'school-1',
        name: 'Alex',
        dateOfBirth: new Date('2019-05-14'),
        preferredName: null,
        gender: null,
        primaryLanguage: null,
        accommodations: null,
        clinicalProfile: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const result = await service.list('school-1', platformAdmin);

    expect(prisma.schoolUser.findFirst).not.toHaveBeenCalled();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Alex');
  });
});
