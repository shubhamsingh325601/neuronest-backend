import { Test } from '@nestjs/testing';
import { PrismaService } from '@common/prisma/prisma.service';
import { ListSchoolsService } from './list-schools.service';

describe('ListSchoolsService', () => {
  const prisma = { school: { findMany: jest.fn() } };
  let service: ListSchoolsService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListSchoolsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListSchoolsService);
  });

  it('lists schools ordered by name', async () => {
    prisma.school.findMany.mockResolvedValue([
      { id: 'school-1', name: 'Ashbrook School', createdAt: new Date(), updatedAt: new Date() },
    ]);

    const result = await service.list();

    expect(prisma.school.findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('school-1');
  });
});
