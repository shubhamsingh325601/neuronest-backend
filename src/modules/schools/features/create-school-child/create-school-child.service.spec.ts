import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CreateSchoolChildService } from './create-school-child.service';

describe('CreateSchoolChildService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    child: { create: jest.fn() },
  };
  let service: CreateSchoolChildService;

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
  const practiceLead: AuthenticatedUser = {
    id: 'lead-1',
    email: 'lead@example.com',
    role: Role.PRACTICE_LEAD,
    status: 'ACTIVE' as never,
  };
  const dto = { name: 'Alex', dateOfBirth: '2019-05-14' };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [CreateSchoolChildService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CreateSchoolChildService);
  });

  it('404s when the school does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue(null);

    await expect(service.create('school-1', dto, platformAdmin)).rejects.toThrow(NotFoundException);
  });

  it('lets a PLATFORM_ADMIN add a child unconditionally, with no parent and the school set', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.child.create.mockResolvedValue({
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
    });

    const result = await service.create('school-1', dto, platformAdmin);

    expect(prisma.schoolUser.findFirst).not.toHaveBeenCalled();
    expect(result.schoolId).toBe('school-1');
    expect(result.parentId).toBeNull();
  });

  it('forbids a SENCO_ADMIN who is not a member of that school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(service.create('school-1', dto, sencoAdmin)).rejects.toThrow(ForbiddenException);
  });

  it('lets a PRACTICE_LEAD add a child at a school they belong to', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'su-lead' });
    prisma.child.create.mockResolvedValue({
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
    });

    const result = await service.create('school-1', dto, practiceLead);

    expect(prisma.schoolUser.findFirst).toHaveBeenCalledWith({
      where: { schoolId: 'school-1', userId: 'lead-1', role: Role.PRACTICE_LEAD },
      select: { id: true },
    });
    expect(result.name).toBe('Alex');
  });
});
