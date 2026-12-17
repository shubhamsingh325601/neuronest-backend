import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import { ListMySchoolsService } from './list-my-schools.service';

describe('ListMySchoolsService', () => {
  const prisma = { schoolUser: { findMany: jest.fn() } };
  let service: ListMySchoolsService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListMySchoolsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListMySchoolsService);
  });

  it('returns the caller\'s memberships, each with its school name', async () => {
    prisma.schoolUser.findMany.mockResolvedValue([
      {
        id: 'su-1',
        schoolId: 'school-1',
        userId: 'user-1',
        role: Role.TEACHER_TA,
        createdAt: new Date(),
        school: { name: 'Riverside Primary School' },
      },
    ]);

    const result = await service.list('user-1');

    expect(prisma.schoolUser.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: { school: { select: { name: true } } },
    });
    expect(result).toEqual([
      { schoolId: 'school-1', schoolName: 'Riverside Primary School', role: Role.TEACHER_TA, createdAt: expect.any(Date) },
    ]);
  });

  it('returns an empty array for a user with no school memberships', async () => {
    prisma.schoolUser.findMany.mockResolvedValue([]);

    const result = await service.list('user-1');

    expect(result).toEqual([]);
  });
});
