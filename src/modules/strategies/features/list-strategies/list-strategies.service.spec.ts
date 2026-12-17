import { Test } from '@nestjs/testing';
import { PrismaService } from '@common/prisma/prisma.service';
import { ListStrategiesService } from './list-strategies.service';

describe('ListStrategiesService', () => {
  const prisma = { strategy: { findMany: jest.fn() } };
  let service: ListStrategiesService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListStrategiesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListStrategiesService);
  });

  it('lists only active strategies, ordered by title', async () => {
    prisma.strategy.findMany.mockResolvedValue([
      {
        id: 'strategy-1',
        title: 'Offer a movement break',
        summary: 'summary',
        body: 'body',
        situationTag: 'transitions',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const result = await service.list({});

    expect(prisma.strategy.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: [{ title: 'asc' }],
    });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('strategy-1');
  });

  it('filters by situationTag when given', async () => {
    prisma.strategy.findMany.mockResolvedValue([]);

    await service.list({ situationTag: 'transitions' });

    expect(prisma.strategy.findMany).toHaveBeenCalledWith({
      where: { isActive: true, situationTag: 'transitions' },
      orderBy: [{ title: 'asc' }],
    });
  });
});
