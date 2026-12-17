import { Test } from '@nestjs/testing';
import { PrismaService } from '@common/prisma/prisma.service';
import { ListSituationsService } from './list-situations.service';

describe('ListSituationsService', () => {
  const prisma = { strategy: { findMany: jest.fn() } };
  let service: ListSituationsService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListSituationsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListSituationsService);
  });

  it('returns distinct, sorted situation tags from active strategies', async () => {
    prisma.strategy.findMany.mockResolvedValue([
      { situationTag: 'sensory-overload' },
      { situationTag: 'transitions' },
    ]);

    const result = await service.list();

    expect(prisma.strategy.findMany).toHaveBeenCalledWith({
      where: { isActive: true, situationTag: { not: null } },
      select: { situationTag: true },
      distinct: ['situationTag'],
      orderBy: [{ situationTag: 'asc' }],
    });
    expect(result).toEqual(['sensory-overload', 'transitions']);
  });
});
